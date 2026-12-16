# Setup

## 1. Install dependencies
```
npm i dexie dexie-react-hooks @upstash/ratelimit @upstash/redis react-markdown
```

## 2. next.config.ts
Cache Components is turned off on purpose (the app is client-driven; there is nothing to cache).
Delete these two lines from your generated config and keep the `turbopack` block:
```
cacheComponents: true,
partialPrefetching: true,
```

## 3. Environment (.env.local, never committed)
| Variable | Notes |
|---|---|
| `GEMINI_API_KEY` | Required. Server-side only. Never use a `NEXT_PUBLIC_` prefix. |
| `GEMINI_MODEL` | Model string, e.g. `gemini-2.5-flash`. Set the exact string for the model you want. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Rate limiting. Without them a per-instance memory fallback is used (fine locally, best-effort on Vercel). |

Your generated `.gitignore` ignores `.env*`, which also hides `.env.example`.
Add `!.env.example` under it if you want the example committed.

## 4. Upstash Redis
Create a free Redis database at upstash.com, copy the REST URL and token into `.env.local`
and into Vercel's Environment Variables.

## 5. Deploy (Vercel)
Add the same env vars in the project settings. The chat route sets `maxDuration = 60`.

## Files that replace your scaffold
`app/layout.tsx`, `app/globals.css`, `app/page.tsx`. `AGENTS.md` is untouched.

## Tuning
Everything adjustable is in `config/app.ts`: history length (N=20), message length,
rate limit (12 per 60 s per IP), backup reminder (7 days or 50 messages, snooze 24 h).
Verity's personality is `persona/verity.ts`.
