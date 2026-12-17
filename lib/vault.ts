// Browser-side memory vault: everything lives in Dexie (IndexedDB), nothing is stored on a server.
import { APP, VAULT } from "@/config/app";
import { db, getSetting, setSetting, type Memory } from "./db";
import { cleanCategory, cleanFact, similar, type NewFact } from "./facts";
import { newId } from "./id";
import { pickFacts, type VaultPick } from "./relevance";

export type { NewFact };
export type LearnMode = "auto" | "ask" | "off";
export type PendingFact = NewFact & { id: string; sourceChatId?: string };

const KEY_MODE = "learnMode";
const KEY_PENDING = "pendingFacts";
const DAY_MS = 86400000;

// ---------- settings ----------
export async function getLearnMode(): Promise<LearnMode> {
  const v = await getSetting<LearnMode>(KEY_MODE);
  return v === "ask" || v === "off" ? v : "auto";
}
export const setLearnMode = (mode: LearnMode) => setSetting(KEY_MODE, mode);

// ---------- what goes to Gemini ----------
/** The newest APP.maxVaultFacts enabled facts, as plain strings for the chat request. */
export async function getVaultForRequest(): Promise<string[]> {
  const on = await db.memories.where("enabled").equals(1).toArray();
  return on
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, APP.maxVaultFacts)
    .map((m) => m.fact.slice(0, APP.maxVaultFactChars));
}

/**
 * v1.0: what goes with ONE message. A few "about you" facts always go along (name, where you live...),
 * plus the facts that match what your last messages talk about. `used` is only the matched part:
 * it is saved on the reply and shown as the "remembered" chip.
 */
export async function getVaultForReply(recentUserTexts: string[]): Promise<VaultPick> {
  const on = await db.memories.where("enabled").equals(1).toArray();
  return pickFacts(on, recentUserTexts);
}

// ---------- add / edit / remove ----------
/** Adds facts that are not already in the vault (cheap similarity check). Returns how many were new. */
export async function addFacts(facts: NewFact[], sourceChatId?: string): Promise<number> {
  return db.transaction("rw", db.memories, async () => {
    const known = (await db.memories.toArray()).map((m) => m.fact);
    const base = Date.now();
    const rows: Memory[] = [];
    for (const f of facts) {
      const fact = cleanFact(f.fact);
      if (!fact || known.some((k) => similar(k, fact))) continue;
      known.push(fact);
      rows.push({
        id: newId(),
        fact,
        category: cleanCategory(f.category),
        enabled: 1,
        sourceChatId,
        createdAt: base + rows.length, // keeps a batch in a stable order
      });
    }
    if (rows.length) await db.memories.bulkAdd(rows);
    return rows.length;
  });
}

export async function addFactManual(raw: string, category: string): Promise<"added" | "duplicate" | "empty"> {
  if (!cleanFact(raw)) return "empty";
  return (await addFacts([{ fact: raw, category }])) ? "added" : "duplicate";
}

export async function updateMemory(id: string, fact: string, category: string) {
  const clean = cleanFact(fact);
  if (!clean) return;
  await db.memories.update(id, { fact: clean, category: cleanCategory(category) });
}
export const setEnabled = (id: string, on: boolean) => db.memories.update(id, { enabled: on ? 1 : 0 });
export const removeMemory = (id: string) => db.memories.delete(id);
export const removeMemories = (ids: string[]) => db.memories.bulkDelete(ids);

export async function wipeVault() {
  await db.transaction("rw", db.memories, db.settings, async () => {
    await db.memories.clear();
    await setSetting(KEY_PENDING, []);
  });
}

// ---------- per chat ----------
export async function deleteMemoriesFromChat(chatId: string) {
  await db.transaction("rw", db.memories, db.settings, async () => {
    await db.memories.filter((m) => m.sourceChatId === chatId).delete();
    await setSetting(
      KEY_PENDING,
      (await getPending()).filter((p) => p.sourceChatId !== chatId),
    );
  });
}

// ---------- tidy up ----------
/** Disabled facts plus anything older than VAULT.tidyAfterDays, oldest first. */
export async function tidyCandidates(): Promise<Memory[]> {
  const cutoff = Date.now() - VAULT.tidyAfterDays * DAY_MS;
  const all = await db.memories.toArray();
  return all.filter((m) => m.enabled === 0 || m.createdAt < cutoff).sort((a, b) => a.createdAt - b.createdAt);
}

// ---------- "ask before saving" ----------
export async function getPending(): Promise<PendingFact[]> {
  return (await getSetting<PendingFact[]>(KEY_PENDING)) ?? [];
}

export async function addPending(facts: NewFact[], sourceChatId: string) {
  await db.transaction("rw", db.settings, db.memories, async () => {
    const pending = await getPending();
    const known = [...(await db.memories.toArray()).map((m) => m.fact), ...pending.map((p) => p.fact)];
    const added: PendingFact[] = [];
    for (const f of facts) {
      const fact = cleanFact(f.fact);
      if (!fact || known.some((k) => similar(k, fact))) continue;
      known.push(fact);
      added.push({ id: newId(), fact, category: cleanCategory(f.category), sourceChatId });
    }
    if (added.length) await setSetting(KEY_PENDING, [...pending, ...added].slice(-VAULT.maxPending));
  });
}

export async function dismissPending(ids: string[]) {
  const drop = new Set(ids);
  await db.transaction("rw", db.settings, async () => {
    await setSetting(
      KEY_PENDING,
      (await getPending()).filter((p) => !drop.has(p.id)),
    );
  });
}

export async function approvePending(ids: string[]) {
  const pick = new Set(ids);
  const chosen = (await getPending()).filter((p) => pick.has(p.id));
  await dismissPending(ids);
  for (const p of chosen) await addFacts([p], p.sourceChatId);
}
