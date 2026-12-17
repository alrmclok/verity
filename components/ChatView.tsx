"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { APP } from "@/config/app";
import { db } from "@/lib/db";
import { retryLast, sendMessage, stopStreaming } from "@/lib/stream";
import { stripImageTags } from "@/lib/chatImages";
import { toast } from "@/lib/toast";
import PendingFacts from "./PendingFacts";
import ReplyBody from "./ReplyBody";
import UserAvatar from "./UserAvatar";
import VerityFace from "./VerityFace";
import ReplyExtras from "./ReplyExtras";
import { ArrowDown, ArrowUp, Copy, RotateCcw, Square } from "lucide-react";

// Desktop = a mouse/trackpad. On phones Enter stays a line break and the box is never auto-focused
// (that would pop the keyboard up on its own).
const isDesktop = () => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

const STARTERS = ["Tell me something fun", "Explain something simply", "Help me plan my week"];

export default function ChatView({ chatId }: { chatId: string }) {
  const data = useLiveQuery(async () => {
    const chat = await db.chats.get(chatId);
    const messages = await db.messages.where("chatId").equals(chatId).sortBy("createdAt");
    return { chat, messages };
  }, [chatId]);

  const [input, setInput] = useState("");
  const [showJump, setShowJump] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const area = useRef<HTMLTextAreaElement>(null);

  const messages = data?.messages ?? [];
  const last = messages.at(-1);
  const streaming = last?.status === "streaming";

  useEffect(() => {
    if (stick.current) bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length, last?.text]);

  // A picture finished loading and made the chat taller: keep following the bottom if you were there.
  useEffect(() => {
    const onMedia = () => {
      if (stick.current) bottom.current?.scrollIntoView({ block: "end" });
    };
    window.addEventListener("verity-media-loaded", onMedia);
    return () => window.removeEventListener("verity-media-loaded", onMedia);
  }, []);

  // Focus the box when you open a chat (desktop only).
  useEffect(() => {
    if (isDesktop()) area.current?.focus();
  }, [chatId, data?.chat?.id]);

  // When a reply ends, the Stop button disappears and focus falls to <body>: put it back in the box.
  const wasStreaming = useRef(false);
  useEffect(() => {
    if (wasStreaming.current && !streaming && isDesktop()) {
      const a = document.activeElement;
      if (!a || a === document.body) area.current?.focus();
    }
    wasStreaming.current = streaming;
  }, [streaming]);

  // Esc stops the reply.
  useEffect(() => {
    if (!streaming) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && stopStreaming(chatId);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [streaming, chatId]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  if (!data) return <div className="h-full" aria-busy="true" />;

  if (!data.chat) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="font-semibold">This chat doesn&apos;t exist in this browser.</p>
        <Link href="/" className="rounded-full bg-sun px-5 py-2 font-semibold hover:bg-sun-deep">
          Back to start
        </Link>
      </div>
    );
  }

  function jumpToLatest() {
    const el = scroller.current;
    if (!el) return;
    stick.current = true;
    setShowJump(false);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: calm ? "auto" : "smooth" });
  }

  function submit(text = input) {
    if (!text.trim() || streaming) return;
    stick.current = true;
    setShowJump(false);
    setInput("");
    sendMessage(chatId, text);
    if (isDesktop()) area.current?.focus();
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied");
    } catch {
      toast("Couldn't copy. Select the text and copy it by hand.", "error");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="truncate border-b border-line bg-snow px-4 py-3 text-sm font-semibold">{data.chat.title}</div>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            const fromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
            stick.current = fromBottom < 160;
            setShowJump(fromBottom > 360); // same value = no re-render
          }}
          className="calm-scroll h-full overflow-y-auto px-3 py-4 md:px-6"
        >
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center gap-4 py-10 text-center">
                <VerityFace size={72} />
                <p className="text-lg font-semibold">Hello, I&apos;m Verity! Your personal helper friend!</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      onClick={() => submit(s)}
                      className="rounded-full border border-line bg-snow px-4 py-2 text-sm hover:bg-sun"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={m.id} className="flex items-start justify-end gap-2">
                  <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-sun px-4 py-2.5 text-[#0d0d0d]">
                    {m.text}
                  </div>
                  <UserAvatar size={32} />
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2">
                  <VerityFace size={32} thinking={m.status === "streaming" && !m.text} speaking={m.status === "streaming" && !!m.text} />
                  <div
                    className={`min-w-0 max-w-[85%] rounded-2xl rounded-bl-md border bg-snow px-4 py-2.5 ${m.status === "error" ? "border-danger" : "border-line"}`}
                  >
                    {m.status === "streaming" && !m.text ? (
                      <span className="flex h-6 items-center gap-1" aria-label="Verity is typing">
                        <span className="dot h-2 w-2 rounded-full bg-muted" />
                        <span className="dot h-2 w-2 rounded-full bg-muted" />
                        <span className="dot h-2 w-2 rounded-full bg-muted" />
                      </span>
                    ) : m.status === "error" ? (
                      <div>
                        <p className="text-danger">{m.text}</p>
                        {i === messages.length - 1 && (
                          <button
                            onClick={() => {
                              retryLast(chatId);
                              if (isDesktop()) area.current?.focus();
                            }}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sun px-4 py-1.5 text-sm font-semibold hover:bg-sun-deep"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Try again</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        <ReplyBody text={m.text} streaming={m.status === "streaming"} />
                      <div className="mt-1 flex flex-wrap items-center justify-end gap-1">
                        <ReplyExtras text={m.text} messageId={m.id}>
                          <button
                            onClick={() => copy(stripImageTags(m.text))}
                            aria-label="Copy reply"
                            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted hover:bg-mist"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy</span>
                          </button>
                        </ReplyExtras>
                      </div>
                      </>
                    )}
                  </div>
                </div>
              ),
            )}
            <div ref={bottom} />
          </div>
        </div>

        {showJump && (
          <button
            onClick={jumpToLatest}
            aria-label="Jump to latest message"
            className="absolute bottom-3 left-1/2 inline-flex h-11 -translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-snow px-4 text-sm font-semibold shadow-md hover:bg-mist"
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
            <span>Latest</span>
          </button>
        )}

      </div>

      <div className="border-t border-line bg-snow px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:px-6">
        <div className="mx-auto max-w-2xl">
          <PendingFacts chatId={chatId} />
          <div className="flex items-end gap-2">
            <textarea
              ref={area}
              value={input}
              rows={1}
              maxLength={APP.maxMessageChars}
              aria-label="Message Verity"
              placeholder="Message Verity"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                // Enter sends, Shift+Enter = new line (desktop). Phones: Enter is always a new line.
                // isComposing: Enter that confirms an IME word (Japanese etc.) must not send.
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && isDesktop()) {
                  e.preventDefault();
                  submit();
                }
              }}
              className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-mist px-4 py-2.5 text-base"
            />
            {streaming ? (
              <button
                onClick={() => stopStreaming(chatId)}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-ink px-5 font-semibold"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                onClick={() => submit()}
                disabled={!input.trim()}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-sun px-5 font-semibold enabled:hover:bg-sun-deep disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
                <span>Send</span>
              </button>
            )}
          </div>
          {input.length > APP.maxMessageChars - 300 && (
            <p className="mt-1 text-xs text-muted">
              {input.length} / {APP.maxMessageChars}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
