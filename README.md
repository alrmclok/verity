# Verity Chat (v0.1)

A joke ChatGPT-style app where you chat with Verity (he/him), a yellow smiley helper friend.
Unofficial fan parody of Verity by ThatMob. Built with Next.js, Dexie and the Gemini API.

- Chats live only in your browser (IndexedDB). There is no database and no accounts.
- Messages are sent to Google's Gemini API to generate replies, so don't share private info.

## Quick start

1. `npm i dexie dexie-react-hooks @upstash/ratelimit @upstash/redis react-markdown`
2. Copy `.env.example` to `.env.local` and fill in `GEMINI_API_KEY` (and `GEMINI_MODEL`).
3. In `next.config.ts`, remove `cacheComponents` and `partialPrefetching` (see `docs/SETUP.md`).
4. `npm run dev`

More in `docs/`: `SETUP.md`, `ARCHITECTURE.md`, `HANDOFF-v0.2.md`.
