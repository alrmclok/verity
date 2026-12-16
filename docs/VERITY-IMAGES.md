# Adding a Verity picture

1. Put the file in `public/images/verity/chat/` (e.g. `wave.png`). JPG, PNG, WebP all work; keep it under about 300 KB.
2. Add one entry to `VERITY_IMAGES` in `config/verityImages.ts`:
   `{ id: "wave", file: "/images/verity/chat/wave.png", alt: "Verity waving", use: "you waving hello" }`
3. Done. The `use` line is what Gemini reads to decide when to show it, so describe the situation, not just the picture. Each entry adds a few tokens to every request, so keep the list reasonable.

Rules: `id` is lowercase letters, digits, `-` and `_`. The id and file name do not have to match.
Sprites: `idle` and `speak` are set in `SPRITES` (same file). Change the extension there if yours is not `.png`.
Test: ask Verity for the picture. If the file path is wrong you see the SVG face and "(picture not found)" instead.
