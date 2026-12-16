// Server-only. Uses Upstash Redis when its env vars exist, otherwise a per-instance memory fallback.
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { RATE } from "@/config/app";

const hasUpstash = !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN;

const upstash = hasUpstash
  ? new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(RATE.max, `${RATE.windowSec} s`),
      prefix: "verity-chat",
    })
  : null;

const hits = new Map<string, number[]>();

export async function checkRate(ip: string): Promise<{ ok: boolean; retryAfterSec: number }> {
  if (upstash) {
    const r = await upstash.limit(ip);
    return { ok: r.success, retryAfterSec: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)) };
  }
  // Fallback: fine for local dev, best-effort on serverless.
  const now = Date.now();
  const windowMs = RATE.windowSec * 1000;
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= RATE.max) {
    return { ok: false, retryAfterSec: Math.ceil((windowMs - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(ip, recent);
  return { ok: true, retryAfterSec: 0 };
}
