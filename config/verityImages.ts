// Verity's premade pictures and sprites. Add a picture = copy the file into public/ and add one line here.

export type ChatImage = {
  /** Short id Gemini writes in the tag: [[img:feet]]. Lowercase letters, digits, - and _ only. */
  id: string;
  /** Path under public/ (starts with a slash). The extension is part of the file name. */
  file: string;
  /** Alt text and the caption shown if the file is missing. */
  alt: string;
  /** Tells Gemini when to show it. This line is sent in the system prompt, so keep it short. */
  use: string;
};

export const VERITY_IMAGES: ChatImage[] = [
  {
    id: "feet",
    file: "/images/verity/chat/feet.jpg",
    alt: "Verity's feet",
    use: "a picture of your feet; when the user asks to see your feet",
  },
  // { id: "wave", file: "/images/verity/chat/wave.png", alt: "Verity waving", use: "you waving hello" },
];

export const CHAT_IMAGE_BY_ID: Record<string, ChatImage> = Object.fromEntries(VERITY_IMAGES.map((i) => [i.id, i]));

/** Avatar sprites. If a file is missing, the old SVG face is used instead. */
export const SPRITES = {
  idle: "/images/verity/idle.png",
  speak: "/images/verity/speak.png",
  /** While a reply streams, the face flips between idle and speak this often. */
  talkMs: 220,
} as const;
