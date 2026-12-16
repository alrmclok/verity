// Server-only. One-shot Gemini call that returns parsed JSON (used by /api/extract).
// If your lib/gemini.ts uses other env var names or another model, change these two lines.
const API_KEY_ENV = "GEMINI_API_KEY";
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

export async function geminiJson(system: string, user: string): Promise<unknown> {
  const key = process.env[API_KEY_ENV];
  if (!key) throw new Error(`${API_KEY_ENV} is not set`);

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);

  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  // JSON mode should return bare JSON, but strip code fences just in case.
  return JSON.parse(text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim());
}
