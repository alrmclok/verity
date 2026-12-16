"use client";

import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BACKUP } from "@/config/app";
import { db, getSetting, setSetting } from "@/lib/db";
import { exportBackup } from "@/lib/backup";

const DAY = 86_400_000;

export default function BackupReminder() {
  useEffect(() => {
    getSetting<number>("firstUseAt").then((v) => {
      if (!v) setSetting("firstUseAt", Date.now());
    });
  }, []);

  const show = useLiveQuery(async () => {
    const [first, last, snoozed] = await Promise.all([
      getSetting<number>("firstUseAt"),
      getSetting<number>("lastBackupAt"),
      getSetting<number>("snoozedUntil"),
    ]);
    const now = Date.now();
    if (snoozed && now < snoozed) return false;
    const since = last ?? first ?? now;
    const newMessages = await db.messages.where("createdAt").above(since).count();
    const total = await db.messages.count();
    if (total === 0) return false;
    return now - since >= BACKUP.everyDays * DAY || newMessages >= BACKUP.everyMessages;
  }, []);

  if (!show) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-28 z-30 rounded-2xl border border-line bg-snow p-4 shadow-lg md:inset-x-auto md:bottom-6 md:right-6 md:w-80"
    >
      <p className="font-semibold">Time for a backup?</p>
      <p className="mt-1 text-sm text-muted">
        Your chats only live in this browser. Clearing site data would erase them.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => exportBackup()}
          className="rounded-full bg-sun px-4 py-2 text-sm font-semibold hover:bg-sun-deep"
        >
          Export backup
        </button>
        <button
          onClick={() => setSetting("snoozedUntil", Date.now() + BACKUP.snoozeHours * 3_600_000)}
          className="rounded-full px-4 py-2 text-sm text-muted hover:bg-mist"
        >
          Remind me later
        </button>
      </div>
    </div>
  );
}
