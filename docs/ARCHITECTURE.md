# Architecture (v1.0)

```
Browser (all personal data)                     Server
  Dexie / IndexedDB                              POST /api/chat
   chats, messages, memories, settings   --->     1. rate limit (Upstash, per IP)
  lib/stream.ts (module-level, not React)         2. validate, keep last N=20 turns
   1. picks vault facts, see Relevance         3. persona + memories
   2. streams the reply into Dexie                4. stream Gemini (REST, SSE) as plain text
   3. reply done: lib/extract.ts (facts)
   4. reply done: first exchange -> title        POST /api/extract   (own rate bucket "extract:<ip>")
                                          --->    one Gemini call, JSON mode, sensitive facts dropped
                                                 POST /api/title     (own rate bucket "title:<ip>")
                                          --->    one tiny Gemini call, max 5 words, 60 output tokens

Profile photo, theme, search, pins, backup import: 100% in the browser. None of it is in any request.
```

## Layout
- `components/AppShell.tsx` is a component, not `app/layout.tsx`. Pages pick `<AppShell>` (sidebar, drawer on mobile) or `<AppShell sidebar={false}>` (`/about`, `/settings`). Both variants mount `<ToastHost />`; the sidebar variant also mounts `<Shortcuts />`.
- Mobile-first: `h-dvh`, safe-area insets, 44px touch targets, drawer sidebar under `md`.

## Profile photo (v0.3)
- `/settings` > "Your profile" (`components/settings/ProfileSection.tsx`). `lib/avatar.ts` `processAvatar()`:
  rejects SVG and non-images and files over `AVATAR.maxInputMB`; `createImageBitmap(file, { imageOrientation: "from-image" })` fixes phone rotation;
  center-crops to a square, draws at `AVATAR.size` (256), exports WebP at `AVATAR.quality` (0.85), JPEG if the browser can't do WebP.
- Stored as a data URL in Dexie `settings` under key `avatar` (display name: `profileName`, only used for the fallback letter).
- Shown by `components/UserAvatar.tsx` next to your messages (live query; yellow circle with your initial if there is no photo).
- **Privacy: the photo is never sent anywhere.** `lib/stream.ts` only sends `{ role, text }` turns and vault fact strings; `/api/title` only gets text. Verity cannot see the photo. Keep it that way: never add `avatar` to a request body.
- Backup: `lib/backup.ts` (format `version: 2`) exports `settings` rows for `avatar` and `profileName` only (not learn mode or reminder times). `lib/importBackup.ts` accepts only `data:image/(webp|jpeg|png);base64,...` under 400 KB, otherwise drops it.

## Theme (v0.3)
- `light | dark | system`. Choice in `localStorage["verity-theme"]` (not Dexie) because the inline script in `app/layout.tsx` (`THEME_INIT_SCRIPT` in `lib/theme.ts`) must read it synchronously before first paint (no white flash). "system" = no key.
- `globals.css`: `@custom-variant dark (&:where(.dark, .dark *))` and `.dark { ... }` re-defines the same `--color-*` names, so every existing utility (`bg-snow`, `text-muted`, ...) follows. Yellow surfaces (`bg-sun`) keep dark text via a `.dark .bg-sun` rule. Code colors are `--code-bg`, `--code-block`.
- UI: `components/ThemeSwitch.tsx` exports `ThemeSwitch` (settings) and `ThemeQuickButton` (sidebar, cycles light > dark > system). "System" follows the OS live.

## Chats list (v0.3)
- **Pin**: `chats.pinned` (0 | 1, already indexed). Sidebar menu has Pin / Unpin; pinned chats sort first, then by `updatedAt`.
- **Search**: sidebar box (debounced `SEARCH.debounceMs`, min `SEARCH.minChars`). Plain case-insensitive `includes` over chat titles and every message in Dexie. Fine at personal scale; if it ever gets slow, add a search index.
- **Titles**: first message's first words are set immediately (`lib/titles.ts` `fallbackTitle`). After the first reply `maybeAiTitle()` in `lib/stream.ts` calls `/api/title`. It only replaces the title while it still equals the first-words title, so a renamed chat is never overwritten. Any failure keeps the first-words title.

## Import backup (v0.3)
- `/settings` > Backup. `lib/importBackup.ts`: `parseBackupFile` validates every row (nothing is written yet) and counts what it found; then **Merge** (every id is re-generated, `messages.chatId` and `memories.sourceChatId` re-mapped, orphans dropped, photo/name only fill an empty slot) or **Replace** (clears chats, messages, memories and swaps avatar / name / pending suggestions in one transaction; learn mode and reminder times stay; asks twice).
- Backup file shape: `{ app, version, exportedAt, chats, messages, memories, settings }` at the top level. Version 1 files (no `settings`) import fine, just without a photo.
- Imported messages are never left as `streaming`.

## Polish (v0.3)
- Copy button under each reply; toasts (`lib/toast.ts` + `ToastHost`) for copy, import, photo and reply errors.
- Desktop: **Enter sends, Shift+Enter = new line**; phones (`pointer: coarse`): Enter = new line. Enter that confirms an IME word does not send. The box is focused on open, after sending, after Try again, and when a reply ends (only if focus fell to the page, so it never steals focus from something you clicked). Phones are never auto-focused.
- Shortcuts: Ctrl/Cmd+K search, Alt+N new chat, Esc stops a reply.

## Verity pictures and sprites (v0.3.5)
- `config/verityImages.ts` is the only place to edit: `VERITY_IMAGES` (id, file, alt, use) and `SPRITES` (idle, speak, `talkMs`). Files live in `public/images/verity/` (sprites) and `public/images/verity/chat/` (pictures). The extension is part of the file name in the config.
- **Gemini chooses**: `lib/gemini.ts` appends `imagePrompt()` (`lib/chatImages.ts`) to the persona. It lists the ids with their `use` line and tells Gemini to write `[[img:id]]` on its own line, after a blank line, at most one per reply, never inside a sentence, never repeat a picture shown recently. The persona file itself is untouched.
- **The app validates**: `splitReply()` only shows a picture when the tag is alone on its line, the id is in the config, and it is the first one in that reply. Anything else (inline tag, unknown id, second tag) is silently dropped. Tags inside code fences are left alone.
- **Streaming**: a half-typed tag on the last line is hidden until it closes, so raw `[[img:fe` never shows.
- **Stored vs shown**: Dexie keeps the reply text with the tag (so Verity remembers what he showed, and the tag is in the history sent to Gemini). It is stripped for display, for the Copy button, and for the title call (`stripImageTags`). Memory extraction only sees the user's own messages, so it never sees tags.
- **Rendering**: `components/ReplyBody.tsx` renders markdown blocks with `components/VerityImage.tsx` between them (tap to enlarge, Esc closes). A missing file shows the SVG face plus the alt text. `verity-media-loaded` keeps the chat pinned to the bottom when a picture loads.
- **Sprites**: `components/VerityFace.tsx` shows `idle`, and flips idle/speak every `talkMs` while a reply is streaming (no flapping with reduced motion). Missing sprite = the old SVG smiley (with its thinking face). Broken paths are remembered for the session so a missing file is requested once.
- Backup is unaffected (only the tag text is in messages).

## Relevance and the "remembered" chip (v1.0)
- Before v1.0 every message carried the newest 50 enabled facts. Now `lib/relevance.ts` `pickFacts()` chooses per message:
  1. "about you" facts (`category === "about"`, newest `VAULT.alwaysAbout` = 5) always go along (name, where you live...). They never show a chip.
  2. Every other enabled fact is scored by words it shares with your last `VAULT.contextMessages` = 2 messages (crude stemming, filler words ignored). The best `VAULT.maxRelevant` = 12 with at least one shared word go along and count as "used".
- `lib/vault.ts` `getVaultForReply(recentUserTexts)` returns `{ send, used }`. `send` is the `memories` array in the `/api/chat` body. `used` is saved on the reply as `messages.usedFacts` (a text snapshot, so editing or deleting a fact later does not change what the chip says).
- UI: `components/ReplyExtras.tsx`, rendered by `ReplyBody` under a finished reply: chip "remembered: N facts" (tap = list) and Regenerate. Only the newest message of a chat gets them, and only if it is a finished Verity reply. `ReplyBody` takes an optional `messageId`; without it the newest reply of the open chat is matched by its text.
- `VAULT.alwaysAbout = 0` makes everything depend on matching. `getVaultForRequest()` (old, newest 50) is still exported but unused.

## Regenerate (v1.0)
- `lib/stream.ts` `regenerateLast(chatId)`: only when the newest message is a finished Verity reply. The old reply is deleted while the new one streams (`generateReply(chatId, { replace: old })`) and is put back if the new one fails, or is stopped before any text. A stop with partial text keeps the partial text.
- Learning (`/api/extract`) is skipped for a regenerated reply (same user message). The title call still runs, but only while the title is still the first-words title.
- Offline check: `generateReply` throws "You're offline..." when `navigator.onLine === false`.

## Export one chat (v1.0)
- `lib/exportChat.ts`: `.md` file built in the browser: title, export date, `**<profile name or You>:**` and `**Verity:**` blocks split by `---`. Only finished messages. `[[img:id]]` tags become `*[picture: id]*`. No photo, no vault facts, no chip.
- Button: `components/ExportChatButton.tsx`, mounted in `AppShell` (mobile header, and a round button at the top right of the chat area on desktop) on `/chat/<id>` only. It can move into the sidebar chat menu if wanted.

## Installable app / PWA (v1.0)
- `app/manifest.ts` (name, standalone, yellow theme, icons) and `public/icons/*` (placeholder smiley art, replace with your own, same names). `app/layout.tsx` adds Apple meta and the touch icon.
- `app/sw.js/route.ts` serves `/sw.js` (force-static, version = `VERCEL_GIT_COMMIT_SHA` or `dev`). `next.config.ts` sends `Cache-Control: no-cache` for it.
- The worker is deliberately small: pages always from the network (offline shows a small "You are offline" page), `/_next/static/*` cache-first, `/images/*` and `/icons/*` stale-while-revalidate, `/api/*` never touched. A new deploy = new version = old caches deleted. `skipWaiting` + `clients.claim`.
- `components/PwaRegister.tsx` (in `app/layout.tsx`): registers in production only, checks for updates when you return to the app (`PWA.updateCheckMinutes`), shows "Verity Chat was updated. Reload" when a replacement worker takes over.
- `components/InstallPrompt.tsx` (in the sidebar `AppShell`) + `lib/pwa.ts`: catches `beforeinstallprompt` at module level; Install button on Chrome/Edge/Android, a Share > Add to Home Screen hint on iOS. Shows after `PWA.installAfterMessages` messages; "Not now" hides it for `PWA.nagAfterDays` days (`settings.installDismissedAt`, not in the backup).
- **Not offline-first.** Chats open only with a connection to the server, because `/chat/[id]` pages are fetched from it. Reading chats offline needs the chat page to be one static shell (idea: `/chat?id=...`), see HANDOFF-v1.1.

## Backup (v1.0)
- `version: 3`: messages may carry `usedFacts`. `lib/importBackup.ts` keeps at most 20 strings per message, each cut to `APP.maxVaultFactChars`. Versions 1 and 2 still import.

## Memory vault (v0.2, unchanged)
- Learning: after a finished reply `learnFromMessage()` (`lib/extract.ts`) runs on the user's last message. Modes (`settings.learnMode`): `auto`, `ask` (`settings.pendingFacts`), `off`.
- Sensitive data: extractor prompt forbids it and `lib/facts.ts` `looksSensitive` drops what slips through (server and browser).
- De-dup: on-device word overlap, `VAULT.dedupeSimilarity`. What is sent: see "Relevance" (v1.0).
- `/settings` vault UI (`SettingsView`): list, edit, add, on/off, delete, Tidy up, wipe all, privacy note, "learned in: <chat>". Delete-chat dialog offers to delete that chat's memories.

## Chat rendering (unchanged)
- `components/Markdown.tsx`: react-markdown + remark-gfm + remark-math + rehype-katex. `.calm-scroll` scrollbars; "Latest" jump button.

## Data (Dexie v1, still no migration)
- `chats`: id, title, createdAt, updatedAt, pinned
- `messages`: id, chatId, role, text, createdAt, status; v1.0 adds optional `usedFacts` (string[], not indexed, so no Dexie version bump)
- `memories`: id, fact, category, enabled, sourceChatId, createdAt
- `settings`: key, value. Keys: `firstUseAt`, `lastBackupAt`, `snoozedUntil`, `learnMode`, `pendingFacts`, `avatar`, `profileName`

## Decisions
- Streaming runs outside React and saves into Dexie as it goes. Replies cut off by a refresh become `error` on next load.
- One chat = one URL: `/chat/[id]`. Gemini over plain REST with `x-goog-api-key`, no SDK.
- Model default: `lib/gemini.ts` uses `gemini-3.5-flash-lite`, while `/api/title` and `lib/geminiJson.ts` default to `gemini-flash-latest`. Set `GEMINI_MODEL` once in `.env` to make all three agree.
- No `config/lore.ts`: niche meme gaps in Verity's knowledge are left alone on purpose.

## Known notes
- In-memory rate limit fallback is per instance; Upstash is the real one.
- A chat message costs up to three Gemini calls (reply, extraction, and once per chat a title). Each has its own rate bucket.
- `/api/title` reads `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-flash-latest`) directly.
- Gemini live behavior (reply, JSON extraction, titles) still needs real-key testing.
- Prices like "$5 and $10" in one line can be read as math. Rare.
- The service worker only registers in a production build (`npm run build && npm start`). In dev there is no worker, on purpose.
- Relevance matching is plain word overlap: English and a little Indonesian. A fact about "ramen" is found by "ramen", not by "noodles". Tell Verity or edit the fact if a topic is missed.
- The `/api/chat` route was not changed in v1.0; it receives fewer facts than before (at most 5 + 12).
