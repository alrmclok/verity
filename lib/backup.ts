import { db, setSetting } from "./db";

export async function exportBackup() {
  const data = {
    app: "verity-chat",
    version: 1,
    exportedAt: new Date().toISOString(),
    chats: await db.chats.toArray(),
    messages: await db.messages.toArray(),
    memories: await db.memories.toArray(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `verity-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  await setSetting("lastBackupAt", Date.now());
  await setSetting("snoozedUntil", 0);
}
