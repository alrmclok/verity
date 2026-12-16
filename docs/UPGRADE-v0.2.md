# Upgrading from v0.1 to v0.2

1. Copy everything in this zip over your project (same folder names). It replaces these v0.1 files:
   `config/app.ts`, `lib/stream.ts`, `components/ChatView.tsx`, `components/Sidebar.tsx`,
   `components/AppShell.tsx`, `components/Markdown.tsx`, `app/globals.css`.
   If you changed any of those yourself, compare before overwriting.
   `components/Markdown.tsx` was written without seeing your old one, so check you did not lose anything custom.
2. Install the new packages:
   `npm i remark-gfm remark-math rehype-katex katex`
3. `.env` needs `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`). If your v0.1 code uses other names,
   edit the top of `lib/geminiJson.ts`.
4. Replace `docs/ARCHITECTURE.md`. No Dexie migration is needed.
5. Try it: ask "what is $x^2 + 1$ when x = i?", then tell Verity something like "I love spicy ramen" and open `/settings`.
