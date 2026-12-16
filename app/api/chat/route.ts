import { APP } from "@/config/app";
import { streamGemini, type Turn } from "@/lib/gemini";
import { checkRate } from "@/lib/ratelimit";

export const maxDuration = 60;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = await checkRate(ip);
  if (!rate.ok) {
    return Response.json(
      { error: `Too many messages. Try again in ${rate.retryAfterSec}s.` },
      { status: 429, headers: { "retry-after": String(rate.retryAfterSec) } },
    );
  }

  let body: { messages?: unknown; memories?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }

  const turns: Turn[] = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m): m is Turn => !!m && (m.role === "user" || m.role === "model") && typeof m.text === "string")
    .map((m) => ({ role: m.role, text: m.text.slice(0, APP.maxMessageChars) }))
    .slice(-APP.historyLimit);
  while (turns.length && turns[0].role !== "user") turns.shift();
  if (!turns.length || turns.at(-1)?.role !== "user") {
    return Response.json({ error: "Nothing to answer." }, { status: 400 });
  }

  const memories = (Array.isArray(body.memories) ? body.memories : [])
    .filter((m): m is string => typeof m === "string")
    .map((m) => m.slice(0, APP.maxVaultFactChars))
    .slice(0, APP.maxVaultFacts);

  return streamGemini(turns, memories);
}
