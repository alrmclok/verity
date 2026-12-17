// Picks which vault facts go along with ONE message (v1.0). Pure: no DB access, no React.
import { APP, VAULT } from "@/config/app";
import type { Memory } from "./db";

export type VaultPick = {
  /** Everything that is sent to Gemini with this message. */
  send: string[];
  /** Only the facts picked because they match the topic. These feed the "remembered" chip. */
  used: string[];
};

// Words that carry no topic. Includes the filler that starts most facts ("Likes ...", "Works as ...").
const SKIP = new Set(
  (
    "the and for with from that this these those user users their his her him she they them very really " +
    "quite just much also not are was were been being has have had does did you your yours our out about " +
    "into over than then there here what when where which who whom how why can will would could should " +
    "like likes liked love loves loved enjoy enjoys hate hates dislike dislikes want wants prefer prefers " +
    "favorite favourite name named called live lives living " +
    "yang dan dari itu ini nya sangat banget juga suka tidak ada untuk dengan"
  ).split(" "),
);

/** Crude on purpose: "games" and "game" match, "programming" and "program" match. */
function stem(w: string): string {
  let s = w;
  if (s.length > 6 && s.endsWith("ing")) s = s.slice(0, -3);
  else if (s.length > 3 && s.endsWith("s")) s = s.slice(0, -1);
  return s.slice(0, 6);
}

function words(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().split(/[\s.,!?;:'"“”‘’()[\]{}\-_/\\]+/)) {
    if (raw.length < 3 || SKIP.has(raw)) continue;
    out.add(stem(raw));
  }
  return out;
}

/**
 * 1. The newest VAULT.alwaysAbout enabled facts of the "about" category always go along.
 * 2. Every other enabled fact is scored by words it shares with the user's recent messages;
 *    the best VAULT.maxRelevant (at least one shared word) go along and count as "used".
 */
export function pickFacts(memories: Memory[], recentUserTexts: string[]): VaultPick {
  const on = memories.filter((m) => m.enabled === 1).sort((a, b) => b.createdAt - a.createdAt);
  const always = VAULT.alwaysAbout > 0 ? on.filter((m) => m.category === "about").slice(0, VAULT.alwaysAbout) : [];
  const alwaysIds = new Set(always.map((m) => m.id));

  const context = new Set<string>();
  for (const t of recentUserTexts) for (const w of words(t)) context.add(w);

  const scored: { m: Memory; score: number }[] = [];
  if (context.size) {
    for (const m of on) {
      if (alwaysIds.has(m.id)) continue;
      let score = 0;
      for (const w of words(m.fact)) if (context.has(w)) score++;
      if (score > 0) scored.push({ m, score });
    }
  }
  scored.sort((a, b) => b.score - a.score || b.m.createdAt - a.m.createdAt);
  const matched = scored.slice(0, VAULT.maxRelevant).map((s) => s.m);

  const cut = (m: Memory) => m.fact.slice(0, APP.maxVaultFactChars);
  return { send: [...always, ...matched].map(cut), used: matched.map(cut) };
}
