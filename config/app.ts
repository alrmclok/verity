// One place for every tunable number. Change here, nothing else.
export const APP = {
  name: "Verity Chat",
  /** Last N messages sent to Gemini per request. */
  historyLimit: 20,
  /** Max characters per user message. */
  maxMessageChars: 4000,
  /** Newest enabled vault facts sent per request. */
  maxVaultFacts: 50,
  maxVaultFactChars: 300,
} as const;

export const RATE = {
  /** Requests allowed per window, per IP. */
  max: 12,
  windowSec: 60,
} as const;

export const BACKUP = {
  /** Remind after this many days without a backup... */
  everyDays: 7,
  /** ...or after this many new messages, whichever comes first. */
  everyMessages: 50,
  /** "Remind me later" snoozes for this many hours. */
  snoozeHours: 24,
} as const;

/** Memory vault (v0.2). */
export const VAULT = {
  /** Facts kept from a single message, at most. */
  maxPerMessage: 5,
  /** Messages shorter than this are not worth an extraction call ("ok", "thanks"). */
  minMessageChars: 12,
  /** Two facts count as the same when their word overlap is at least this (0 to 1). */
  dedupeSimilarity: 0.7,
  /** "Tidy up" suggests facts older than this many days, plus every disabled fact. */
  tidyAfterDays: 90,
  /** "Ask before saving" keeps at most this many waiting suggestions. */
  maxPending: 20,
  categories: ["about", "likes", "dislikes", "work", "goals", "habits", "other"],
} as const;
