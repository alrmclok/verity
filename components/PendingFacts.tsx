"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { approvePending, dismissPending, getPending } from "@/lib/vault";

/** "Ask before saving" mode: facts Verity wants to remember wait here for a yes or no. */
export default function PendingFacts({ chatId }: { chatId?: string }) {
  const all = useLiveQuery(() => getPending(), []);
  const items = (all ?? []).filter((p) => !chatId || p.sourceChatId === chatId);
  if (!items.length) return null;
  const ids = items.map((p) => p.id);

  return (
    <div className="mb-2 rounded-2xl border border-line bg-mist p-3 text-sm" role="region" aria-label="Memory suggestions">
      <p className="mb-2 font-semibold">Remember {items.length === 1 ? "this" : "these"} about you?</p>
      <ul className="max-h-44 space-y-1 overflow-y-auto calm-scroll">
        {items.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-xl bg-snow px-3 py-1">
            <span className="min-w-0 flex-1 break-words py-2">{p.fact}</span>
            <button
              onClick={() => approvePending([p.id])}
              className="h-11 shrink-0 rounded-full bg-sun px-4 font-semibold hover:bg-sun-deep"
            >
              Save
            </button>
            <button onClick={() => dismissPending([p.id])} className="h-11 shrink-0 rounded-full px-3 text-muted hover:bg-mist">
              Skip
            </button>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div className="mt-2 flex gap-2">
          <button onClick={() => approvePending(ids)} className="h-11 rounded-full bg-sun px-4 font-semibold hover:bg-sun-deep">
            Save all
          </button>
          <button onClick={() => dismissPending(ids)} className="h-11 rounded-full px-4 text-muted hover:bg-snow">
            Skip all
          </button>
        </div>
      )}
    </div>
  );
}
