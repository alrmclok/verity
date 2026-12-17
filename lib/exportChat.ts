// Export ONE chat as a Markdown file (v1.0). Runs in the browser, nothing is uploaded.
import { EXPORT } from "@/config/app";
import { db, getSetting } from "./db";

const IMG_LINE = /^[ \t]*\[\[img:([^\]\s]+)\]\][ \t]*$/gim;
const IMG_ANY = /\[\[img:[^\]]*\]\]/g;

/** Verity's picture tags become a plain note, so the file reads well outside the app. */
function cleanReply(text: string): string {
  return text
    .replace(IMG_LINE, (_all, id: string) => `*[picture: ${id}]*`)
    .replace(IMG_ANY, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function slug(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, EXPORT.fileNameMaxChars)
    .replace(/-+$/g, "");
}

export async function buildChatMarkdown(chatId: string): Promise<{ filename: string; markdown: string } | null> {
  const chat = await db.chats.get(chatId);
  if (!chat) return null;
  const msgs = (await db.messages.where("chatId").equals(chatId).sortBy("createdAt")).filter(
    (m) => m.status === "done" && m.text.trim(),
  );
  if (!msgs.length) return null;

  const name = ((await getSetting<string>("profileName")) ?? "").trim().slice(0, EXPORT.nameMaxChars) || "You";
  const day = new Date().toISOString().slice(0, 10);
  const blocks = msgs.map((m) => {
    const who = m.role === "user" ? name : "Verity";
    const body = m.role === "user" ? m.text.trim() : cleanReply(m.text);
    return `**${who}:**\n\n${body}`;
  });
  const head = `# ${chat.title}\n\n*Exported from Verity Chat on ${day}. Unofficial fan parody, not affiliated with ThatMob.*\n\n`;
  return {
    filename: `${slug(chat.title) || "chat"}-${day}.md`,
    markdown: head + blocks.join("\n\n---\n\n") + "\n",
  };
}

/** Builds the file and starts the download. "empty" = nothing finished to export yet. */
export async function exportChatMarkdown(chatId: string): Promise<"ok" | "empty"> {
  const built = await buildChatMarkdown(chatId);
  if (!built) return "empty";
  const blob = new Blob([built.markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = built.filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "ok";
}
