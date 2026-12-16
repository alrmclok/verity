import { APP } from "@/config/app";
import { db, type Message } from "./db";
import { learnFromMessage } from "./extract";
import { newId } from "./id";
import { getVaultForRequest } from "./vault";

// Streaming lives OUTSIDE React, so switching chats mid-reply never loses the answer:
// text is written into Dexie as it arrives and the UI just live-queries it.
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
    ...(chat?.title === "New chat" ? { title: text.replace(/\s+/g, " ").slice(0, 40) } : {}),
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

async function generateReply(chatId: string) {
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
  let lastWrite = 0;
  const flush = (force = false) => {
    const t = Date.now();
    if (force || t - lastWrite > 100) {
      lastWrite = t;
      return db.messages.update(reply.id, { text: acc });
    }
  };

  try {
    // Newest enabled vault facts (max APP.maxVaultFacts). A vault hiccup must not block the chat.
    const memories = await getVaultForRequest().catch(() => [] as string[]);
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
    await db.messages.update(reply.id, { text: acc, status: "done" });

    // Reply finished: learn from the user's last message in the background.
    const lastUser = history.at(-1);
    if (lastUser?.role === "user") void learnFromMessage(chatId, lastUser.text);
  } catch (e) {
    const aborted = ctrl.signal.aborted;
    await db.messages.update(reply.id, {
      text: aborted ? acc : acc || (e instanceof Error ? e.message : "Something went wrong."),
      status: aborted && acc.trim() ? "done" : "error",
    });
    if (aborted && !acc.trim()) await db.messages.delete(reply.id);
  } finally {
    controllers.delete(chatId);
    await db.chats.update(chatId, { updatedAt: Date.now() });
  }
}
