// Server-only. Talks to Gemini over plain REST, so there is no SDK to keep up to date.
import { imagePrompt } from "@/lib/chatImages";
import { VERITY_PROMPT } from "@/persona/verity";

export type Turn = { role: "user" | "model"; text: string };

export async function streamGemini(turns: Turn[], memories: string[] = []): Promise<Response> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!key) return Response.json({ error: "The server has no GEMINI_API_KEY set." }, { status: 500 });

  const base = VERITY_PROMPT + imagePrompt(); // imagePrompt(): the picture tag rules (v0.3.5)
  const system = memories.length
    ? `${base}\n\nThings you know about the user (they can edit these):\n${memories.map((m) => `- ${m}`).join("\n")}`
    : base;

  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
        ],
      }),
    },
  );

  if (!upstream.ok || !upstream.body) {
    console.error("Gemini error", upstream.status, await upstream.text().catch(() => ""));
    return Response.json({ error: "Verity could not reach Gemini. Try again in a moment." }, { status: 502 });
  }

  const reader = upstream.body.getReader();
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  let buf = "";

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) return controller.close();
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        try {
          const json = JSON.parse(line.slice(5).trim());
          const parts = json.candidates?.[0]?.content?.parts ?? [];
          const text = parts.map((p: { text?: string }) => p.text ?? "").join("");
          if (text) controller.enqueue(enc.encode(text));
        } catch {
          /* ignore partial or non-JSON lines */
        }
      }
    },
    cancel() {
      reader.cancel();
    },
  });

  return new Response(stream, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}