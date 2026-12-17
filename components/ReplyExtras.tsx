"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { RotateCw } from "lucide-react";
import { chatIdFromPath } from "@/lib/chatPath";
import { db } from "@/lib/db";
import { regenerateLast } from "@/lib/stream";

/**
 * Under a finished reply (v1.0): the "remembered: N facts" chip and the Regenerate button.
 * Only the newest message of a chat gets them, and only when it is a finished Verity reply.
 * With `messageId` the match is exact; without it the newest reply of the open chat is matched by its text.
 */
export default function ReplyExtras({ text, messageId }: { text: string; messageId?: string }) {
  const urlChatId = chatIdFromPath(usePathname());
  const [open, setOpen] = useState(false);

  const info = useLiveQuery(async () => {
    const chatId = messageId ? (await db.messages.get(messageId))?.chatId : urlChatId;
    if (!chatId) return null;
    const newest = await db.messages
      .orderBy("createdAt")
      .reverse()
      .filter((m) => m.chatId === chatId)
      .first();
    if (!newest || newest.role !== "model" || newest.status !== "done") return null;
    if (messageId ? newest.id !== messageId : newest.text !== text) return null;
    return { chatId, used: newest.usedFacts ?? [] };
  }, [messageId, urlChatId, text]);

  if (!info) return null;
  const n = info.used.length;

  return (
    <div className="-mt-1">
      <div className="flex flex-wrap items-center gap-1">
        {n > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="min-h-11 rounded-full px-3 text-sm text-muted hover:bg-mist"
          >
            remembered: {n} {n === 1 ? "fact" : "facts"}
          </button>
        )}
        <button
          type="button"
          onClick={() => void regenerateLast(info.chatId)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted hover:bg-mist"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Regenerate</span>
        </button>
      </div>
      {open && n > 0 && (
        <ul className="mt-1 list-disc space-y-1 rounded-xl bg-mist py-2 pl-7 pr-3 text-sm">
          {info.used.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
