# Handoff for v0.4 (paste this into a new chat)

Project: Verity Chat, joke ChatGPT-style app (Verity from ThatMob, he/him, unofficial fan parody).
Stack: Next.js 16 (App Router, no src/, Cache Components OFF), TypeScript, Tailwind v4, Dexie, Gemini REST, Upstash.
Rules from the owner: design first and no code until they say "go code"; deliver code as a zip with a /docs folder;
`/README.md` may be replaced and updated each release (the old "don't touch README" rule is lifted).
Read `docs/ARCHITECTURE.md` and `config/app.ts` first. Ask for any file you have not seen before overwriting it
(`lib/vault.ts`, `lib/chats.ts`, `lib/gemini.ts` and the settings sub-components were never shown).

## Done in v0.3 / v0.3.1 / v0.3.5 (v0.3.5: Verity picture tags + idle/speak sprites, see ARCHITECTURE) (v0.3.1: the photo was missing from the backup file; fixed)
Profile photo (256px WebP, Dexie `settings.avatar`, never sent to the AI), light/dark/system theme, pin, search,
Gemini titles (`/api/title`), import backup (merge/replace), copy button, toasts, shortcuts,
Enter = send / Shift+Enter = new line on desktop, box refocus after sending.

## v0.4 scope: Fish Audio voice (design first)
- A "Speak" button on a reply that reads only the first N words (configurable cap in `config/app.ts`, e.g. 40) to keep cost low.
- API: https://fish.audio/. The key stays server-side in `app/api/tts/route.ts` with its own rate bucket (reuse `lib/ratelimit.ts`); it must never reach the browser.
- Off by default (setting). Cache audio per message (Dexie blob or Cache API) so replaying is free. Show a toast on failure.
- Open questions to settle in design: voice model choice, whether a fan voice of a real person is okay to use, cost cap per day.
- Answer: the verity one, it's already public so I think safe to use. If it got taken then just make it an error so I could change it to other model. Or just make it optional update, not v0.4, so could be skipped.

## v0.4+ candidates (pick in design, do not build unasked)
- Incognito chat (no memory extraction for that chat)
- Edit your last message / regenerate Verity's reply
- Verity avatar for the bot side
- Persona sliders (chaos level, reply length, how much he teases)
- "remembered: ..." chip when a vault fact is used
- Export one chat as Markdown
- PWA install
- Easter eggs for certain phrases

## Not wanted
- `config/lore.ts` / meme lore injection: owner decided to leave Verity's niche-meme gaps alone.

## Known notes
- In-memory rate limit fallback is per instance; Upstash is the real one.
- Gemini live behavior (reply, extraction JSON, titles) needs real-key testing; check the browser console and Network tab on the first run.
- Backup is `version: 2` (adds `settings`: avatar, profileName). Import also reads version 1 files.
