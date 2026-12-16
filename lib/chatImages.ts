import { CHAT_IMAGE_BY_ID, VERITY_IMAGES } from "@/config/verityImages";

// Works on both server and browser (no imports that need either).
//
// Reply format: Gemini writes [[img:id]] on a line of its own. The text stays saved with the tag (so Verity
// remembers what he showed) and it is only turned into a picture at display time.
//   - the tag must be alone on its line (between paragraphs). Inside a sentence it is just removed.
//   - only ids from config/verityImages.ts count; anything else is dropped.
//   - at most one picture per reply.

const TAG_LINE = /^\[\[img:([a-z0-9_-]+)\]\]$/i;
const TAG_ANY = /\[\[img:[^\]\n]*\]\]/gi;
// "[", "[[", "[[i", ..., "[[img:fe", "[[img:fe]" : a tag that is still being typed.
const TAG_PARTIAL = /^\[(?:\[(?:i(?:m(?:g(?::[a-z0-9_-]*\]{0,2})?)?)?)?)?$/i;

export type Segment = { type: "md"; text: string } | { type: "img"; id: string };

/** Extra system-prompt text that teaches Gemini the tag. Empty when there are no pictures. */
export function imagePrompt(): string {
  if (!VERITY_IMAGES.length) return "";
  const list = VERITY_IMAGES.map((i) => `- ${i.id}: ${i.use}`).join("\n");
  return (
    `\n\nPictures you can show:\n` +
    `You have a few premade pictures. To show one, put its tag on a line of its own, after a blank line, ` +
    `usually at the end of your reply: [[img:id]]\n` +
    `Rules: show a picture only when the user asks to see it or it clearly fits the moment. At most one per reply. ` +
    `Never put a tag inside a sentence or a list. Use only the ids below and never invent one. ` +
    `Do not show the same picture again if you showed it in the last few messages. ` +
    `React to the picture naturally in your words and never mention the tag.\n${list}`
  );
}

/** Text without any picture tags (for copying, titles). */
export function stripImageTags(text: string): string {
  return text.replace(TAG_ANY, "").replace(/\n{3,}/g, "\n\n").trim();
}

/** Splits a reply into markdown blocks and (at most one) picture. */
export function splitReply(text: string, streaming: boolean): Segment[] {
  const lines = text.split("\n");

  if (streaming && lines.length) {
    // Hide a tag that is still arriving, so raw "[[img:fe" never flashes on screen.
    const last = lines[lines.length - 1];
    if (!TAG_LINE.test(last.trim()) && last.trim() && TAG_PARTIAL.test(last.trim())) lines.pop();
    else lines[lines.length - 1] = last.replace(/\s*\[\[img:[a-z0-9_-]*\]?$/i, "");
  }

  const out: Segment[] = [];
  let buf: string[] = [];
  let inFence = false;
  let shown = false;
  const flush = () => {
    const t = buf.join("\n").trim();
    if (t) out.push({ type: "md", text: t });
    buf = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) inFence = !inFence;
    if (inFence) {
      buf.push(line);
      continue;
    }
    const m = TAG_LINE.exec(line.trim());
    if (m) {
      const id = m[1].toLowerCase();
      if (!shown && CHAT_IMAGE_BY_ID[id]) {
        flush();
        out.push({ type: "img", id });
        shown = true;
      }
      continue; // a tag line never reaches the markdown
    }
    buf.push(line.replace(TAG_ANY, ""));
  }
  flush();
  return out;
}
