"use client";

import { useState } from "react";
import { exportChatMarkdown } from "@/lib/exportChat";
import { toast } from "@/lib/toast";

/** Round download button: saves this chat as a .md file (v1.0). */
export default function ExportChatButton({ chatId, className = "" }: { chatId: string; className?: string }) {
  const [busy, setBusy] = useState(false);

  async function run() {
    if (busy) return;
    setBusy(true);
    try {
      if ((await exportChatMarkdown(chatId)) === "empty") {
        toast("Nothing to export yet. Send a message first.", "error");
      }
    } catch {
      toast("Could not export this chat.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      aria-label="Export this chat as Markdown"
      title="Export chat (.md)"
      className={`flex h-11 w-11 items-center justify-center rounded-full border border-line bg-snow hover:bg-mist disabled:opacity-50 ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3v12" />
        <path d="m7 11 5 5 5-5" />
        <path d="M5 21h14" />
      </svg>
    </button>
  );
}
