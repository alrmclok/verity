# Handoff for v1.1 (paste this into a new chat)

Project: Verity Chat, joke ChatGPT-style app (Verity from ThatMob, he/him, unofficial fan parody). **v1.0 is deployed.**
Stack: Next.js 16 (App Router, no src/, Cache Components OFF), TypeScript, Tailwind v4, Dexie, Gemini REST, Upstash.
Rules from the owner: design first and no code until they say "go code"; deliver code as a zip with a /docs folder;
`/README.md` may be replaced and updated each release.
Read `docs/ARCHITECTURE.md` and `config/app.ts` first. Ask for any file you have not seen before overwriting it
(never shown so far: `Sidebar`, the message bubble component, `/settings` page and its other sections, `app/api/*` routes,
`lib/chatImages.ts`, `lib/toast.ts`, `config/verityImages.ts`, `persona/verity.ts`).

## Done in v1.0
PWA (manifest, small service worker, install banner, update bar), Regenerate newest reply, export one chat as Markdown,
"remembered" chip with per-message relevance picking (+ 5 always-on "about" facts), backup version 3.

## Next: Fish Audio voice (answers from the owner)
- "Speak" button on a reply, reads only the first N words (cap in `config/app.ts`, about 40), cut at a sentence end.
- Key stays server-side in `app/api/tts/route.ts` with its own rate bucket (`lib/ratelimit.ts`). Never reaches the browser.
- Off by default (setting). Cache audio per message + voice model id (Dexie blob). Keep audio out of the backup. Toast on failure.
- Voice model: the public Verity one is fine. If it is taken down, return an error so the owner can swap the model (env var), or skip it.
- Still to settle: daily cost cap, and clean text before sending (markdown, picture tags, math).
- Idea: swap to the speak sprite while the audio plays.

## Other candidates (pick in design, do not build unasked)
- Read chats offline: make the chat page one static shell (e.g. `/chat?id=...`) so the service worker can serve it
- Install button in /settings (the banner only shows once, after a few messages)
- Incognito chat (no memory extraction for that chat)
- Edit your last message
- Verity avatar for the bot side
- Persona sliders (chaos level, reply length, how much he teases)
- Easter eggs for certain phrases
- Move Export into the sidebar chat menu

## Not wanted
- `config/lore.ts` / meme lore injection: the owner decided to leave Verity's niche-meme gaps alone.

## Known notes
- In-memory rate limit fallback is per instance; Upstash is the real one.
- Relevance matching is plain word overlap, so a fact is only found by its own words.
- The service worker only runs in production builds. Pages are never cached (offline = "You are offline" page).
- Gemini live behavior (reply, extraction JSON, titles) needs real-key testing.
