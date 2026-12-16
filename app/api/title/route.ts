import { TITLE } from "@/config/app";
import { checkRate } from "@/lib/ratelimit";
import { cleanTitle } from "@/lib/titles";

export const maxDuration = 30;

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

async function callGemini(prompt: string, withNoThinking: boolean) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text:
              `Write a chat title of at most 5 words for the conversation below. ` +
              `Same language as the user. Reply with the title only: no quotes, no punctuation at the end.`,
          },
        ],
      },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 60,
        ...(withNoThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    }),
  });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = await checkRate(`title:${ip}`);
  if (!rate.ok) return Response.json({ error: "Too many requests." }, { status: 429 });

  let body: { user?: unknown; reply?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const user = typeof body.user === "string" ? body.user.slice(0, TITLE.userChars) : "";
  const reply = typeof body.reply === "string" ? body.reply.slice(0, TITLE.replyChars) : "";
  if (!user.trim()) return Response.json({ error: "Nothing to title." }, { status: 400 });

  const prompt = `User: ${user}\n\nVerity: ${reply}`;
  try {
    let res = await callGemini(prompt, true);
    // Some models reject thinkingBudget 0; try once without it.
    if (res.status === 400) res = await callGemini(prompt, false);
    if (!res.ok) return Response.json({ error: "Title failed." }, { status: 502 });
    const data = await res.json();
    const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((p: { text?: string }) => p.text ?? "")
      .join("");
    const title = cleanTitle(text);
    if (!title) return Response.json({ error: "Empty title." }, { status: 502 });
    return Response.json({ title });
  } catch {
    return Response.json({ error: "Title failed." }, { status: 502 });
  }
}
