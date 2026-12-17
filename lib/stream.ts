import { APP, VAULT } from "@/config/app";
import { db, type Message } from "./db";
import { learnFromMessage } from "./extract";
import { stripImageTags } from "./chatImages";
import { newId } from "./id";
import { toast } from "./toast";
import { cleanTitle, DEFAULT_TITLE, fallbackTitle } from "./titles";
import { getVaultForReply } from "./vault";

// Streaming lives OUTSIDE React, so switching chats mid-reply never loses the answer:
// text is written into Dexie as it arrives and the UI just live-queries it.
//
// PRIVACY NOTE (v0.3): the profile photo is NOT part of any request in this file.
// Only { role, text } turns and vault fact strings leave the browser.
const controllers = new Map<string, AbortController>();

export const isStreaming = (chatId: string) => controllers.has(chatId);

export function stopStreaming(chatId: string) {
  controllers.get(chatId)?.abort();
}

export async function sendMessage(chatId: string, raw: string) {
  const text = raw.trim().slice(0, APP.maxMessageChars);
  if (!text || controllers.has(chatId)) return;
  const now = Date.now();
  await db.messages.add({ id: newId(), chatId, role: "user", text, createdAt: now, status: "done" });
  const chat = await db.chats.get(chatId);
  await db.chats.update(chatId, {
    updatedAt: now,
    ...(chat?.title === DEFAULT_TITLE ? { title: fallbackTitle(text) } : {}),
  });
  await generateReply(chatId);
}

/** Drops a failed reply and asks again. */
export async function retryLast(chatId: string) {
  if (controllers.has(chatId)) return;
  const last = await db.messages.where("chatId").equals(chatId).sortBy("createdAt").then((m) => m.at(-1));
  if (last?.role === "model" && last.status === "error") await db.messages.delete(last.id);
  await generateReply(chatId);
}

/**
 * v1.0: asks again for the newest Verity reply. The old reply is removed while the new one streams
 * and is put back if the new one fails or is stopped before any text. Learning is skipped (same user message).
 */
export async function regenerateLast(chatId: string) {
  if (controllers.has(chatId)) return;
  const msgs = await db.messages.where("chatId").equals(chatId).sortBy("createdAt");
  const last = msgs.at(-1);
  if (!last || last.role !== "model" || last.status !== "done") return;
  await db.messages.delete(last.id);
  await generateReply(chatId, { replace: last });
}

/**
 * After the very first reply, asks Gemini for a short title. Only runs while the chat still has
 * the "first words" title, so a title the user renamed is never overwritten. Any failure keeps
 * the first-words title.
 */
async function maybeAiTitle(chatId: string, replyText: string) {
  try {
    const msgs = await db.messages.where("chatId").equals(chatId).sortBy("createdAt");
    const users = msgs.filter((m) => m.role === "user");
    if (users.length !== 1) return;
    const first = users[0].text;
    const chat = await db.chats.get(chatId);
    if (!chat || chat.title !== fallbackTitle(first)) return;

    const res = await fetch("/api/title", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ user: first, reply: replyText }),
    });
    if (!res.ok) return;
    const { title } = (await res.json()) as { title?: string };
    const clean = cleanTitle(title ?? "");
    if (!clean) return;
    const again = await db.chats.get(chatId);
    if (again && again.title === fallbackTitle(first)) await db.chats.update(chatId, { title: clean });
  } catch {
    /* keep the first-words title */
  }
}

async function generateReply(chatId: string, opts: { replace?: Message } = {}) {
  const all = await db.messages.where("chatId").equals(chatId).sortBy("createdAt");
  const history = all
    .filter((m) => m.role === "user" || m.status === "done")
    .slice(-APP.historyLimit)
    .map((m) => ({ role: m.role, text: m.text }));
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length) return;

  const reply: Message = {
    id: newId(), chatId, role: "model", text: "", createdAt: Date.now(), status: "streaming",
  };
  await db.messages.add(reply);
  const ctrl = new AbortController();
  controllers.set(chatId, ctrl);

  let acc = "";
  let used: string[] = []; // v1.0: facts that matched this reply (the "remembered" chip)
  let lastWrite = 0;
  const flush = (force = false) => {
    const t = Date.now();
    if (force || t - lastWrite > 100) {
      lastWrite = t;
      return db.messages.update(reply.id, { text: acc });
    }
  };

  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error("You're offline. Reconnect and try again.");
    }
    // v1.0: only facts that fit THIS message go along (plus a few "about you" ones). The matched facts are
    // saved on the reply for the "remembered" chip. A vault hiccup must not block the chat.
    const recent = history
      .filter((h) => h.role === "user")
      .slice(-VAULT.contextMessages)
      .map((h) => h.text);
    const pick = await getVaultForReply(recent).catch(() => ({ send: [] as string[], used: [] as string[] }));
    used = pick.used;
    const memories = pick.send;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history, memories }),
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Something went wrong. Try again.");
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += dec.decode(value, { stream: true });
      await flush();
    }
    if (!acc.trim()) throw new Error("Verity had no answer. Try rephrasing your message.");
    await db.messages.update(reply.id, {
      text: acc,
      status: "done",
      ...(used.length ? { usedFacts: used } : {}),
    });

    // Reply finished: learn from the user's last message and title the chat, both in the background.
    // A regenerated reply skips learning: it is the same user message, already learned from.
    const lastUser = history.at(-1);
    if (!opts.replace && lastUser?.role === "user") void learnFromMessage(chatId, lastUser.text);
    void maybeAiTitle(chatId, stripImageTags(acc));
  } catch (e) {
    const aborted = ctrl.signal.aborted;
    const message = e instanceof Error ? e.message : "Something went wrong.";
    if (opts.replace && (!aborted || !acc.trim())) {
      // A regenerate that failed, or was stopped before any text: the old reply comes back.
      await db.messages.delete(reply.id);
      await db.messages.put(opts.replace);
      if (!aborted) toast(message, "error");
    } else {
      await db.messages.update(reply.id, {
        text: aborted ? acc : acc || message,
        status: aborted && acc.trim() ? "done" : "error",
        ...(aborted && acc.trim() && used.length ? { usedFacts: used } : {}),
      });
      if (aborted && !acc.trim()) await db.messages.delete(reply.id);
      if (!aborted) toast(message, "error");
    }
  } finally {
    controllers.delete(chatId);
    await db.chats.update(chatId, { updatedAt: Date.now() });
  }
}
