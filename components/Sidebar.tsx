"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { MoreHorizontal, Pin } from "lucide-react";
import { db } from "@/lib/db";
import { createChat, deleteChat, renameChat } from "@/lib/chats";
import { exportBackup } from "@/lib/backup";
import { deleteMemoriesFromChat } from "@/lib/vault";
import { SEARCH } from "@/config/app";
import { ThemeQuickButton } from "./ThemeSwitch";
import DeleteChatDialog from "./DeleteChatDialog";
import VerityFace from "./VerityFace";

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [q, setQ] = useState(""); // debounced
  useEffect(() => {
    const t = window.setTimeout(() => setQ(query.trim().toLowerCase()), SEARCH.debounceMs);
    return () => window.clearTimeout(t);
  }, [query]);
  const searching = q.length >= SEARCH.minChars;

  // Pinned chats first, then newest. While searching: chats whose title or any message contains the text.
  const chats = useLiveQuery(async () => {
    const all = await db.chats.orderBy("updatedAt").reverse().toArray();
    let list = all;
    if (searching) {
      const hit = new Set<string>();
      await db.messages.each((m) => {
        if (m.text.toLowerCase().includes(q)) hit.add(m.chatId);
      });
      list = all.filter((c) => c.title.toLowerCase().includes(q) || hit.has(c.id));
    }
    return [...list.filter((c) => c.pinned === 1), ...list.filter((c) => c.pinned !== 1)];
  }, [q, searching]);
  // How many memories each chat taught Verity (for the delete prompt).
  const memCounts = useLiveQuery(async () => {
    const counts: Record<string, number> = {};
    await db.memories.each((m) => {
      if (m.sourceChatId) counts[m.sourceChatId] = (counts[m.sourceChatId] ?? 0) + 1;
    });
    return counts;
  }, []);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  async function onNew() {
    const id = await createChat();
    router.push(`/chat/${id}`);
    onNavigate?.();
  }

  async function onDelete(id: string, alsoMemories: boolean) {
    const wasActive = pathname === `/chat/${id}`;
    await deleteChat(id);
    if (alsoMemories) await deleteMemoriesFromChat(id);
    setConfirmId(null);
    setMenuId(null);
    if (wasActive) router.push("/");
  }

  return (
    <div className="flex h-full flex-col bg-snow">
      <div className="flex items-center gap-2 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
        <VerityFace size={30} />
        <span className="text-lg font-bold">Verity</span>
      </div>

      <div className="px-3">
        <button
          onClick={onNew}
          className="w-full rounded-full bg-sun px-4 py-3 text-left font-semibold hover:bg-sun-deep"
        >
          + New chat
        </button>
      </div>

      <div className="px-3 pt-3">
        <input
          data-chat-search
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQuery("")}
          placeholder="Search chats (Ctrl+K)"
          aria-label="Search chats"
          className="h-11 w-full rounded-full border border-line bg-mist px-4 text-base"
        />
      </div>

      <nav aria-label="Chats" className="calm-scroll mt-2 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {chats?.length === 0 && (
          <p className="px-3 py-2 text-sm text-muted">
            {searching ? `No chats match "${query.trim()}".` : "No chats yet. Start one with the yellow button."}
          </p>
        )}
        {chats?.map((c) => {
          const active = pathname === `/chat/${c.id}`;
          return (
            <div key={c.id} className={`rounded-xl ${active ? "bg-mist" : ""}`}>
              {renaming === c.id ? (
                <input
                  autoFocus
                  value={draft}
                  maxLength={80}
                  aria-label="Chat name"
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => setRenaming(null)}
                  onKeyDown={async (e) => {
                    if (e.key === "Enter") {
                      await renameChat(c.id, draft);
                      setRenaming(null);
                      setMenuId(null);
                    }
                    if (e.key === "Escape") setRenaming(null);
                  }}
                  className="m-1 w-[calc(100%-0.5rem)] rounded-lg border border-line px-3 py-2"
                />
              ) : (
                <div className="flex items-center">
                  <Link
                    href={`/chat/${c.id}`}
                    onClick={onNavigate}
                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl px-3 py-3 hover:bg-mist"
                  >
                    {c.pinned === 1 && (
                      <Pin aria-label="Pinned" className="h-3.5 w-3.5 shrink-0 text-muted" />
                    )}
                    <span className="truncate">{c.title}</span>
                  </Link>
                  <button
                    aria-label={`Options for ${c.title}`}
                    aria-expanded={menuId === c.id}
                    onClick={() => {
                      setMenuId(menuId === c.id ? null : c.id);
                      setConfirmId(null);
                    }}
                    className="mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-mist"
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {menuId === c.id && renaming !== c.id && (
                <div className="flex flex-wrap items-center gap-2 px-3 pb-3 text-sm">
                  {confirmId === c.id ? (
                    <DeleteChatDialog
                      memoryCount={memCounts?.[c.id] ?? 0}
                      onConfirm={(also) => onDelete(c.id, also)}
                      onCancel={() => setConfirmId(null)}
                    />
                  ) : (
                    <>
                      <button
                        onClick={async () => {
                          await db.chats.update(c.id, { pinned: c.pinned === 1 ? 0 : 1 });
                          setMenuId(null);
                        }}
                        className="rounded-full border border-line px-3 py-1.5 hover:bg-mist"
                      >
                        {c.pinned === 1 ? "Unpin" : "Pin"}
                      </button>
                      <button
                        onClick={() => {
                          setDraft(c.title);
                          setRenaming(c.id);
                        }}
                        className="rounded-full border border-line px-3 py-1.5 hover:bg-mist"
                      >
                        Rename
                      </button>
                      <button
                        onClick={() => setConfirmId(c.id)}
                        className="rounded-full border border-line px-3 py-1.5 text-danger hover:bg-mist"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 text-sm">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/settings" onClick={onNavigate} className="font-semibold underline underline-offset-2">
            Settings
          </Link>
          <button onClick={() => exportBackup()} className="font-semibold underline underline-offset-2">
            Export backup
          </button>
          <Link href="/about" onClick={onNavigate} className="text-muted underline underline-offset-2">
            About
          </Link>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-xs text-muted">Unofficial fan parody. Chats stay in this browser.</p>
          <ThemeQuickButton />
        </div>
      </div>
    </div>
  );
}
