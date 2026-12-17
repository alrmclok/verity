"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { RotateCw } from "lucide-react";
import { chatIdFromPath } from "@/lib/chatPath";
import { db } from "@/lib/db";
import { regenerateLast } from "@/lib/stream";

export default function ReplyExtras({
  text,
  messageId,
  children,
}: {
  text: string;
  messageId?: string;
  children?: ReactNode;
}) {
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

  const n = info?.used.length ?? 0;

  return (
    <>
      {info && n > 0 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold text-muted hover:bg-mist"
        >
          remembered: {n} {n === 1 ? "fact" : "facts"}
        </button>
      )}
      {info && (
        <button
          type="button"
          onClick={() => void regenerateLast(info.chatId)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:bg-mist"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Regenerate</span>
        </button>
      )}
      {children}
      {info && open && n > 0 && (
        <ul className="mt-1 w-full list-disc space-y-1 rounded-xl bg-mist py-2 pl-7 pr-3 text-xs">
          {info.used.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}
    </>
  );
}
