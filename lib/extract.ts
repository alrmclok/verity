// Browser side of learning: after a finished reply, ask /api/extract for facts and file them.
import { VAULT } from "@/config/app";
import { sanitizeFacts } from "./facts";
import { addFacts, addPending, getLearnMode } from "./vault";

/** Best-effort. Never throws, never blocks the chat. */
export async function learnFromMessage(chatId: string, text: string) {
  try {
    const clean = text.trim();
    if (clean.length < VAULT.minMessageChars) return;
    const mode = await getLearnMode();
    if (mode === "off") return;

    const res = await fetch("/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: clean }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { facts?: unknown };
    const facts = sanitizeFacts(data.facts); // re-checked here too, the server is not the only filter
    if (!facts.length) return;

    if (mode === "ask") await addPending(facts, chatId);
    else await addFacts(facts, chatId);
  } catch {
    /* learning is a bonus, a failure here must not touch the chat */
  }
}
