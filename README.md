# Verity Chat

A joke ChatGPT-style chat app where the AI is **Verity** (from ThatMob, he/him). Unofficial fan parody, not affiliated with ThatMob.
Your chats, memories and profile photo live **only in your browser** (IndexedDB). Nothing is stored on a server database.

## Features (v0.3.5)
- Multiple chats with streaming replies, Markdown, tables and math (KaTeX)
- Chat list: pin, rename, delete, search (titles and messages), Gemini-written titles
- Memory vault: Verity learns facts you tell him (auto, ask first, or off); edit, disable, delete, "Tidy up"
- Profile photo (shrunk on your device, shown only in the chat, never sent to Verity)
- Verity can show premade pictures when it fits (e.g. "show me your feet"), and his avatar speaks while he types. Add your own in `config/verityImages.ts`
- Light / Dark / System theme
- Export and import backup (merge or replace)
- Desktop: Enter sends, Shift+Enter new line, Ctrl+K search, Alt+N new chat, Esc stops a reply. Phones: Enter is a new line.

## Stack
Next.js 16 (App Router), TypeScript, Tailwind v4, Dexie, Gemini REST API, Upstash Redis (rate limiting).

## Run it
```bash
npm install
cp .env.example .env   # or create .env by hand
npm run dev
```
`.env`:
```
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-flash-latest   # optional
UPSTASH_REDIS_REST_URL=...         # optional locally (falls back to in-memory limit)
UPSTASH_REDIS_REST_TOKEN=...
```
Deploy on Vercel and set the same variables there.

## Where things are
- `config/app.ts`: every tunable number (history, limits, avatar size, title length, search)
- `config/verityImages.ts`: Verity's pictures and sprites (files go in `public/images/verity/`)
- `lib/stream.ts`: streaming, vault facts, titles
- `app/api/{chat,extract,title}/route.ts`: the only server routes
- `docs/ARCHITECTURE.md`: how it fits together; `docs/UPGRADE-v0.3.md`: upgrade steps; `docs/HANDOFF-v0.4.md`: next version

## Privacy
The server only sees message text (and vault fact text) while a request is running. The profile photo, chat history and memories never leave the browser except in a backup file you export yourself.

## Roadmap
v0.4: Fish Audio voice (capped word count), then see `docs/HANDOFF-v0.4.md`.
