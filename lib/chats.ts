import { db, type Chat } from "./db";
import { stopStreaming } from "./stream";

import { newId } from "./id";
export { newId };

/** Creates a chat, or reuses an existing empty one so the list doesn't fill with blanks. */
export async function createChat(): Promise<string> {
  const latest = await db.chats.orderBy("updatedAt").reverse().first();
  if (latest && (await db.messages.where("chatId").equals(latest.id).count()) === 0) {
    return latest.id;
  }
  const now = Date.now();
  const chat: Chat = { id: newId(), title: "New chat", createdAt: now, updatedAt: now, pinned: 0 };
  await db.chats.add(chat);
  return chat.id;
}

export async function renameChat(id: string, title: string) {
  const t = title.trim().slice(0, 80);
  if (t) await db.chats.update(id, { title: t });
}

export async function deleteChat(id: string) {
  stopStreaming(id);
  await db.transaction("rw", db.chats, db.messages, async () => {
    await db.messages.where("chatId").equals(id).delete();
    await db.chats.delete(id);
  });
}
