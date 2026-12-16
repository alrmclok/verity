"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createChat } from "@/lib/chats";

/**
 * Desktop keyboard shortcuts (no effect on touch keyboards):
 *   Ctrl/Cmd + K   focus chat search
 *   Alt + N        new chat
 *   Esc            stop the reply (handled in ChatView, where the chat id is known)
 */
export default function Shortcuts() {
  const router = useRouter();

  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        const boxes = Array.from(document.querySelectorAll<HTMLInputElement>("[data-chat-search]"));
        const visible = boxes.find((b) => b.offsetParent !== null);
        if (visible) {
          e.preventDefault();
          visible.focus();
          visible.select();
        }
      } else if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        router.push(`/chat/${await createChat()}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return null;
}
