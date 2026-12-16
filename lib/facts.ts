// Pure helpers shared by the browser (vault) and the server (/api/extract). No DB, no React.
import { APP, VAULT } from "@/config/app";

export type NewFact = { fact: string; category: string };

const STOP = new Set(
  ("a an the and or but of to in on at for with from by as is are was were be been being it its this that " +
    "these those user users their his her him he she they them very really quite just so much lot also " +
    "yang dan di ke dari itu ini nya sangat banget juga").split(" "),
);

function tokens(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .split(/[\s.,!?;:'"“”‘’()[\]{}\-_/\\]+/)
      .filter((w) => w.length > 1 && !STOP.has(w)),
  );
}

/** Cheap on-device duplicate check: word overlap (Jaccard) after dropping filler words. */
export function similar(a: string, b: string, threshold: number = VAULT.dedupeSimilarity): boolean {
  const A = tokens(a);
  const B = tokens(b);
  if (A.size === 0 || B.size === 0) return a.trim().toLowerCase() === b.trim().toLowerCase();
  let shared = 0;
  for (const t of A) if (B.has(t)) shared++;
  return shared / (A.size + B.size - shared) >= threshold;
}

export function cleanFact(s: string): string {
  return s.replace(/\s+/g, " ").trim().slice(0, APP.maxVaultFactChars);
}

export function cleanCategory(c: string): string {
  const k = c.trim().toLowerCase();
  return (VAULT.categories as readonly string[]).includes(k) ? k : "other";
}

// Second line of defence: the extractor prompt already says "skip sensitive data",
// but a model can slip, so anything that looks sensitive is dropped here too.
const SENSITIVE: RegExp[] = [
  /\b(password|passcode|passphrase|pin|otp|cvv|cvc|2fa|api[ -]?key|secret key|private key|token)\b/i,
  /kata ?sandi|\bsandi\b|kode (otp|verifikasi)/i,
  /\b(ssn|social security|passport|driver'?s? licen[cs]e|national id|id number|nik|ktp|npwp)\b/i,
  /\b(credit|debit) card\b|\bcard number\b|\bbank\b|\baccount number\b|\brekening\b|\biban\b/i,
  /\b(salary|income|gaji|debts?|loans?|hutang|savings?|tabungan|net worth)\b/i,
  /\b(diagnos|medic|prescri|therap|depress|anxiet|disorder|illness|disease|cancer|diabet|pregnan|allerg|surger|disabilit|adhd|autis|penyakit|obat)\w*/i,
  /\b\d{9,}\b/,
  /[\w.+-]+@[\w-]+\.[\w.]+/,
];

export function looksSensitive(fact: string): boolean {
  return SENSITIVE.some((re) => re.test(fact));
}

/** Accepts whatever the model returned and gives back a short, safe, de-duplicated list. */
export function sanitizeFacts(raw: unknown): NewFact[] {
  const list: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { facts?: unknown }).facts)
      ? (raw as { facts: unknown[] }).facts
      : [];
  const out: NewFact[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const { fact, category } = item as { fact?: unknown; category?: unknown };
    if (typeof fact !== "string") continue;
    const clean = cleanFact(fact);
    if (clean.length < 3 || looksSensitive(clean)) continue;
    if (out.some((o) => similar(o.fact, clean))) continue;
    out.push({ fact: clean, category: cleanCategory(typeof category === "string" ? category : "") });
    if (out.length >= VAULT.maxPerMessage) break;
  }
  return out;
}
