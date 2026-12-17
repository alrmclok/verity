import { APP, IMPORT } from "@/config/app";
import { db, type Chat, type Memory, type Message } from "./db";
import { isValidAvatarDataUrl } from "./avatar";
import { newId } from "./id";

/**
 * Backup import (v0.3).
 * Reads the JSON that "Export backup" writes. It looks for the arrays chats / messages / memories /
 * settings either at the top level or under a "data" / "tables" key, and checks every row before
 * anything is written. Nothing is written until the user picks Merge or Replace.
 */
export type ParsedBackup = {
  chats: Chat[];
  messages: Message[];
  memories: Memory[];
  settings: { key: string; value: unknown }[];
  skipped: number;
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string";
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export class ImportError extends Error {}

export async function parseBackupFile(file: File): Promise<ParsedBackup> {
  if (file.size > IMPORT.maxFileMB * 1024 * 1024) throw new ImportError("That file is too big to be a backup.");
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    throw new ImportError("That isn't a valid JSON backup file.");
  }
  if (!isObj(raw)) throw new ImportError("That file doesn't look like a Verity backup.");
  const root = isObj(raw.data) ? raw.data : isObj(raw.tables) ? raw.tables : raw;

  const arr = (k: string): unknown[] => (Array.isArray(root[k]) ? (root[k] as unknown[]) : []);
  let skipped = 0;

  const chats: Chat[] = [];
  for (const c of arr("chats")) {
    if (isObj(c) && str(c.id) && str(c.title)) {
      chats.push({
        id: c.id,
        title: c.title.slice(0, 80),
        createdAt: num(c.createdAt) ? c.createdAt : Date.now(),
        updatedAt: num(c.updatedAt) ? c.updatedAt : Date.now(),
        pinned: c.pinned === 1 ? 1 : 0,
      });
    } else skipped++;
  }

  const messages: Message[] = [];
  for (const m of arr("messages")) {
    if (isObj(m) && str(m.id) && str(m.chatId) && (m.role === "user" || m.role === "model") && str(m.text)) {
      // v1.0: the "remembered" chip facts. Anything that is not a short list of strings is dropped.
      const usedFacts = Array.isArray(m.usedFacts)
        ? (m.usedFacts as unknown[]).filter(str).slice(0, 20).map((s) => s.slice(0, APP.maxVaultFactChars))
        : [];
      messages.push({
        id: m.id,
        chatId: m.chatId,
        role: m.role,
        text: m.text,
        createdAt: num(m.createdAt) ? m.createdAt : Date.now(),
        status: m.status === "error" ? "error" : "done", // nothing imported is still "streaming"
        ...(usedFacts.length ? { usedFacts } : {}),
      });
    } else skipped++;
  }

  const memories: Memory[] = [];
  for (const m of arr("memories")) {
    if (isObj(m) && str(m.id) && str(m.fact) && m.fact.trim()) {
      memories.push({
        id: m.id,
        fact: m.fact.slice(0, 300),
        category: str(m.category) ? m.category : "other",
        enabled: m.enabled === 0 ? 0 : 1,
        sourceChatId: str(m.sourceChatId) ? m.sourceChatId : undefined,
        createdAt: num(m.createdAt) ? m.createdAt : Date.now(),
      });
    } else skipped++;
  }

  const settings: { key: string; value: unknown }[] = [];
  for (const s of arr("settings")) {
    if (!(isObj(s) && str(s.key))) {
      skipped++;
      continue;
    }
    if (s.key === "avatar" && !isValidAvatarDataUrl(s.value)) {
      skipped++; // a bad photo is dropped, the rest still imports
      continue;
    }
    if (s.key === "profileName" && !(str(s.value) && s.value.length <= 60)) {
      skipped++;
      continue;
    }
    settings.push({ key: s.key, value: s.value });
  }

  if (!chats.length && !messages.length && !memories.length && !settings.length) {
    throw new ImportError("No chats, memories or settings found in that file.");
  }
  return { chats, messages, memories, settings, skipped };
}

// Settings that describe this browser's state, not the person's data. Never imported on Merge.
const MERGE_SKIP = new Set(["firstUseAt", "lastBackupAt", "snoozedUntil", "pendingFacts", "learnMode"]);

/** Merge: everything gets a NEW id, so nothing can collide with what is already here. */
export async function mergeBackup(b: ParsedBackup) {
  const chatMap = new Map<string, string>();
  const chats = b.chats.map((c) => {
    const id = newId();
    chatMap.set(c.id, id);
    return { ...c, id };
  });
  const messages = b.messages
    .filter((m) => chatMap.has(m.chatId)) // orphan messages are dropped
    .map((m) => ({ ...m, id: newId(), chatId: chatMap.get(m.chatId)! }));
  const memories = b.memories.map((m) => ({
    ...m,
    id: newId(),
    sourceChatId: m.sourceChatId ? chatMap.get(m.sourceChatId) : undefined,
  }));

  await db.transaction("rw", db.chats, db.messages, db.memories, db.settings, async () => {
    await db.chats.bulkAdd(chats);
    await db.messages.bulkAdd(messages);
    await db.memories.bulkAdd(memories);
    // Profile photo / name only fill an empty slot; they never replace what is set.
    for (const s of b.settings) {
      if (MERGE_SKIP.has(s.key)) continue;
      if ((s.key === "avatar" || s.key === "profileName") && (await db.settings.get(s.key))) continue;
      if (s.key === "avatar" || s.key === "profileName") await db.settings.put(s);
    }
  });
  return { chats: chats.length, messages: messages.length, memories: memories.length };
}

/**
 * Replace: wipes chats, messages and memories, and swaps the profile photo / name / waiting suggestions
 * for the backup's. Browser-state settings (learn mode, backup reminder times) are left alone.
 */
export async function replaceWithBackup(b: ParsedBackup) {
  const messages = b.messages.filter((m) => b.chats.some((c) => c.id === m.chatId));
  await db.transaction("rw", db.chats, db.messages, db.memories, db.settings, async () => {
    await Promise.all([db.chats.clear(), db.messages.clear(), db.memories.clear()]);
    await db.settings.bulkDelete(["avatar", "profileName", "pendingFacts"]);
    await db.chats.bulkAdd(b.chats);
    await db.messages.bulkAdd(messages);
    await db.memories.bulkAdd(b.memories);
    await db.settings.bulkPut(b.settings.filter((s) => !MERGE_SKIP.has(s.key)));
  });
  return { chats: b.chats.length, messages: messages.length, memories: b.memories.length };
}
