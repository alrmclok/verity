# v0.3.5 (on top of v0.3.1)

New: `config/verityImages.ts`, `lib/chatImages.ts`, `components/{ReplyBody,VerityImage}.tsx`, `docs/VERITY-IMAGES.md`.
Replaced: `lib/gemini.ts` (adds the picture rules to the system prompt; persona file untouched), `lib/stream.ts` (title call gets text without tags),
`components/ChatView.tsx`, `components/VerityFace.tsx` (sprites with SVG fallback; now a client component), `README.md`, `docs/*`, `package.json` (version).
`components/Markdown.tsx` is NOT changed.

Check: put `idle` and `speak` sprites in `public/images/verity/`. I assumed `idle.png` and `speak.png`; if your names or extensions differ, edit `SPRITES` in `config/verityImages.ts`.
`public/images/verity/chat/feet.jpg` is already registered as `feet`. No new packages, no migration.
Try: "show me your feet" (picture under his reply), then "tell me about your day" (no picture), and rename feet.jpg to test the missing-file fallback.
