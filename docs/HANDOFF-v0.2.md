# Handoff for v0.2 (paste this into a new chat)

Project: Verity Chat, joke ChatGPT-style app (Verity from ThatMob, he/him, unofficial fan parody).
Stack: Next.js 16 (App Router, no src/, Cache Components OFF), TypeScript, Tailwind v4, Dexie, Gemini REST, Upstash.
Rules from the owner: design first and no code until they say so; deliver code as a zip with a /docs folder.
Read `docs/ARCHITECTURE.md` and `config/app.ts` first.

## v0.2 scope: memory vault
- After each finished reply, a second small Gemini call extracts facts from the user's last message as JSON
  (`{ fact, category }`). Add `app/api/extract/route.ts` (reuse `lib/ratelimit.ts`), return JSON only.
- De-duplicate similar facts. The extractor must skip sensitive data (passwords, IDs, health, finances).
- Setting: auto-learn on/off, or "ask before saving".
- Send only the newest `APP.maxVaultFacts` (50) enabled facts per request. The chat route already accepts `memories: string[]`; the client does not send them yet. Wire this up in `lib/stream.ts`.
- Settings page at `/settings` using `<AppShell sidebar={false}>`: list, edit, add, enable/disable, delete,
  "Tidy up" (review old or disabled facts and delete in one go), wipe all, and the privacy note.
- Show "learned in: <chat title>" per fact (`sourceChatId`).
- Delete-chat prompt: "also delete memories learned in this chat?"
- Include memories in backup (already exported). Import comes in v0.3.

## v0.3 (later)
Pin, search, Gemini-written titles, import backup, polish.

## Known notes
- The in-memory rate limit fallback is per instance; Upstash is the real one.
- Gemini was not exercised live during the v0.1 build (no key in the build sandbox): first run with a real key is the real test.
