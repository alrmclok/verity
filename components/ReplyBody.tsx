"use client";

import { useMemo } from "react";
import { splitReply } from "@/lib/chatImages";
import Markdown from "./Markdown";
import VerityImage from "./VerityImage";

/**
 * A finished or streaming reply: markdown blocks, with Verity's picture (if any) between them.
 */
export default function ReplyBody({
  text,
  streaming,
}: {
  text: string;
  streaming: boolean;
}) {
  const segments = useMemo(() => splitReply(text, streaming), [text, streaming]);
  return (
    <div className="flex flex-col gap-3">
      {segments.map((s, i) =>
        s.type === "md" ? <Markdown key={i} text={s.text} /> : <VerityImage key={i} id={s.id} />,
      )}
    </div>
  );
}
