# Architecture (v0.2)

```
Browser (all personal data)                     Server
  Dexie / IndexedDB                              POST /api/chat
   chats, messages, memories, settings   --->     1. rate limit (Upstash, per IP)
  lib/stream.ts (module-level, not React)         2. validate, keep last N=20 turns
   1. reads newest enabled vault facts (max 50)   3. persona + memories
   2. streams the reply into Dexie                4. stream Gemini (REST, SSE) as plain text
   3. when the reply is done: lib/extract.ts
                                                 POST /api/extract
                                          --->    1. rate limit (own bucket "extract:<ip>")
                                                  2. one Gemini call, JSON mode
                                                  3. drop sensitive facts, de-dupe, max 5
```

## Layout
- `components/AppShell.tsx` is a component, not `app/layout.tsx`. Pages pick `<AppShell>` (sidebar, drawer on mobile) or `<AppShell sidebar={false}>` (`/about`, `/settings`).
- Mobile-first: `h-dvh`, safe-area insets, 44px touch targets, drawer sidebar under `md`.

## Memory vault (v0.2)
- **Learning**: after a finished reply, `lib/stream.ts` calls `learnFromMessage()` (`lib/extract.ts`) with the user's last message. Short messages (< `VAULT.minMessageChars`) and "off" mode skip the call.
- **Modes** (`settings.learnMode`): `auto` saves facts straight away, `ask` puts them in `settings.pendingFacts` and `components/PendingFacts.tsx` shows Save / Skip above the message box (and on `/settings`), `off` learns nothing. Saved facts are still used in every mode.
- **Sensitive data**: the extractor prompt forbids it and `lib/facts.ts` (`looksSensitive`) drops anything that still looks like passwords, IDs, health, money, long numbers or emails. It runs on the server and again in the browser.
- **De-duplication**: cheap and on-device (`similar()` in `lib/facts.ts`): word overlap after dropping filler words, threshold `VAULT.dedupeSimilarity`. The extractor is NOT told about existing facts, which keeps tokens low.
- **What is sent**: `getVaultForRequest()` returns the newest `APP.maxVaultFacts` (50) enabled facts as strings; `/api/chat` already accepted `memories`.
- **Settings page** `/settings`: learning mode, waiting suggestions, add, edit, on/off switch, delete, "Tidy up" (disabled facts plus anything older than `VAULT.tidyAfterDays`, delete in one go), wipe all, privacy note. Each fact shows "learned in: <chat title>" from `sourceChatId` ("a deleted chat" if the chat is gone, "added by you" if manual).
- **Delete a chat**: `components/DeleteChatDialog.tsx` offers "Also delete N memories learned in this chat" (unticked by default).
- **Backup**: memories were already exported. Import comes in v0.3.

## Chat rendering
- `components/Markdown.tsx`: react-markdown + remark-gfm (tables) + remark-math + rehype-katex (KaTeX). `\( \)` and `\[ \]` are converted to `$` / `$$` first (code is left alone).
- Scrolling: `.calm-scroll` in `globals.css` = slim scrollbar that only shows while hovering (desktop), no scrollbar on touch screens, `overscroll-behavior: contain`. Also used for code blocks, tables, the message box, the sidebar list. The chat has a "Latest" button when you scroll up, and stops auto-scrolling while you read older text.

## Key decisions (unchanged from v0.1)
- Streaming runs outside React and saves into Dexie as it goes, so switching chats mid-reply loses nothing.
- Replies cut off by a refresh are marked `error` on next load and show "Try again".
- Titles: first 40 characters of the first message (Gemini titles come in v0.3).
- One chat = one URL: `/chat/[id]`. Data is read client-side.
- Gemini is called over plain REST with `x-goog-api-key`, no SDK.

## Data (Dexie v1, no migration needed)
- `chats`: id, title, createdAt, updatedAt, pinned
- `messages`: id, chatId, role (`user` | `model`), text, createdAt, status
- `memories`: id, fact, category, enabled, sourceChatId, createdAt
- `settings`: key, value (`firstUseAt`, `lastBackupAt`, `snoozedUntil`, `learnMode`, `pendingFacts`)

## Known notes
- The in-memory rate limit fallback is per instance; Upstash is the real one.
- Every chat message now costs up to two Gemini calls (reply + extraction). Extraction has its own rate bucket.
- `lib/geminiJson.ts` reads `GEMINI_API_KEY` and optional `GEMINI_MODEL` (default `gemini-flash-latest`). If `lib/gemini.ts` uses other names, change them in that one file.
- Gemini has still not been exercised live: first run with a real key is the real test (reply, extraction JSON, math).
- Prices like "$5 and $10" in one line can be read as math. Rare; fix later if it shows up.
