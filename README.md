# Verity Chat

A joke ChatGPT-style chat app where the AI is **Verity** (from ThatMob, he/him). Unofficial fan parody, not affiliated with ThatMob.
Your chats, memories and profile photo live **only in your browser** (IndexedDB). Nothing is stored in a server database.

## Features (v1.0)
- Multiple chats with streaming replies, Markdown, tables and math (KaTeX)
- Chat list: pin, rename, delete, search (titles and messages), Gemini-written titles
- Memory vault: Verity learns facts you tell him (auto, ask first, or off); edit, disable, delete, "Tidy up"
- **"remembered: N facts"** under a reply shows which saved facts matched what you were talking about
- **Regenerate** the newest Verity reply
- **Export a chat as Markdown** (download button in the chat header)
- **Installable app (PWA)**: add it to your home screen or desktop
- Profile photo (shrunk on your device, shown only in the chat, never sent to Verity)
- Verity can show premade pictures when it fits, and his avatar speaks while he types. Add your own in `config/verityImages.ts`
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
The service worker (install + offline page) only runs in a production build: `npm run build && npm start`.

## Deploy (Vercel)
1. Set the same environment variables on Vercel. Use Upstash for real, the in-memory fallback is per instance.
2. Deploy. Open the live site, send a few messages, and check the first replies, titles and "learned" facts with your real key.
3. Check the install: Chrome/Edge show an Install button after a few messages, iOS Safari: Share > Add to Home Screen.
4. Replace the placeholder icons in `public/icons/` with your own art (same file names).

## Where things are
- `config/app.ts`: every tunable number (history, limits, relevance, export, install banner)
- `config/verityImages.ts`: Verity's pictures and sprites (files go in `public/images/verity/`)
- `lib/stream.ts`: streaming, regenerate, vault facts, titles
- `lib/relevance.ts`: which vault facts go with a message
- `lib/exportChat.ts`: Markdown export
- `app/manifest.ts`, `app/sw.js/route.ts`, `lib/pwa.ts`: the installable app
- `app/api/{chat,extract,title}/route.ts`: the only server routes
- `docs/ARCHITECTURE.md`: how it fits together; `docs/UPGRADE-v1.0.md`: upgrade steps; `docs/HANDOFF-v1.1.md`: next version

## Privacy
The server only sees message text and a few vault fact texts while a request is running. The profile photo, chat history and memories never leave the browser except in a backup or Markdown file you export yourself. Chats are not cached by the service worker.

## Roadmap
After v1.0: Fish Audio voice (capped word count), then see `docs/HANDOFF-v1.1.md`.
