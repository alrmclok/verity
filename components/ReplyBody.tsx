"use client";

import { useMemo } from "react";
import { splitReply } from "@/lib/chatImages";
import Markdown from "./Markdown";
import ReplyExtras from "./ReplyExtras";
import VerityImage from "./VerityImage";

/**
 * A finished or streaming reply: markdown blocks, with Verity's picture (if any) between them.
 * v1.0: under a finished reply that is the newest message of the chat, ReplyExtras adds the
 * "remembered" chip and the Regenerate button. `messageId` is optional; without it the newest
 * reply of the open chat is recognised by its text.
 */
export default function ReplyBody({
  text,
  streaming,
  messageId,
}: {
  text: string;
  streaming: boolean;
  messageId?: string;
}) {
  const segments = useMemo(() => splitReply(text, streaming), [text, streaming]);
  return (
    <div className="flex flex-col gap-3">
      {segments.map((s, i) =>
        s.type === "md" ? <Markdown key={i} text={s.text} /> : <VerityImage key={i} id={s.id} />,
      )}
      {!streaming && <ReplyExtras text={text} messageId={messageId} />}
    </div>
  );
}
