import { TITLE } from "@/config/app";

export const DEFAULT_TITLE = "New chat";

/** The "first words" title used right away and as the fallback if Gemini fails. */
export function fallbackTitle(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, TITLE.maxChars) || DEFAULT_TITLE;
}

/** Cleans a model-written title: one line, no quotes or trailing dots, capped. */
export function cleanTitle(raw: string) {
  const one = raw
    .replace(/\s+/g, " ")
    .replace(/^["'“”‘’`*#\s]+|["'“”‘’`*\s.]+$/g, "")
    .trim();
  return one.slice(0, TITLE.maxChars).trim();
}
