import { db, setSetting } from "./db";

// Settings that belong to the person (not to this browser's state) and travel with the backup.
const BACKUP_SETTING_KEYS = ["avatar", "profileName"];

export async function exportBackup() {
  const data = {
    app: "verity-chat",
    version: 3, // v3 (v1.0): a message may carry usedFacts. Older files still import.
    exportedAt: new Date().toISOString(),
    chats: await db.chats.toArray(),
    messages: await db.messages.toArray(),
    memories: await db.memories.toArray(),
    settings: await db.settings.where("key").anyOf(BACKUP_SETTING_KEYS).toArray(),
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
