import Dexie, { type Table } from "dexie";

export type Chat = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  pinned: 0 | 1; // used from v0.3
};

export type Message = {
  id: string;
  chatId: string;
  role: "user" | "model";
  text: string;
  createdAt: number;
  status: "done" | "streaming" | "error";
  /** v1.0: vault facts picked because they matched this reply's topic (the "remembered" chip). Not indexed, no migration. */
  usedFacts?: string[];
};

// Created now so v0.2 (memory vault) needs no migration.
export type Memory = {
  id: string;
  fact: string;
  category: string;
  enabled: 0 | 1;
  sourceChatId?: string;
  createdAt: number;
};

export type Setting = { key: string; value: unknown };

class VerityDB extends Dexie {
  chats!: Table<Chat, string>;
  messages!: Table<Message, string>;
  memories!: Table<Memory, string>;
  settings!: Table<Setting, string>;

  constructor() {
    super("verity-chat");
    this.version(1).stores({
      chats: "id, updatedAt, pinned",
      messages: "id, chatId, createdAt, status",
      memories: "id, createdAt, enabled",
      settings: "key",
    });
    // A reply cut off by a refresh must not stay "streaming" forever.
    this.on("ready", () =>
      this.messages.where("status").equals("streaming").modify({ status: "error" }),
    );
  }
}

export const db = new VerityDB();

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await db.settings.get(key))?.value as T | undefined;
}
export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value });
}
