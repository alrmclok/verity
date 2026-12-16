"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { VAULT } from "@/config/app";
import { removeMemories, tidyCandidates } from "@/lib/vault";

/** Review disabled and old facts, untick the ones to keep, delete the rest in one go. */
export default function TidyUp({ onClose }: { onClose: () => void }) {
  const items = useLiveQuery(() => tidyCandidates(), []);
  const [kept, setKept] = useState<Set<string>>(new Set()); // everything starts ticked for deletion
  if (!items) return null;

  const doomed = items.filter((m) => !kept.has(m.id));

  function toggle(id: string) {
    setKept((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="rounded-2xl border border-line bg-mist p-3">
      <p className="font-semibold">Tidy up</p>
      <p className="mb-2 text-sm text-muted">
        Facts that are turned off, or older than {VAULT.tidyAfterDays} days. Untick any you want to keep.
      </p>

      {items.length === 0 ? (
        <p className="py-2 text-sm">Nothing to tidy up. Your vault is clean!</p>
      ) : (
        <ul className="calm-scroll max-h-72 space-y-1 overflow-y-auto">
          {items.map((m) => (
            <li key={m.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-snow px-3 py-2">
                <input
                  type="checkbox"
                  checked={!kept.has(m.id)}
                  onChange={() => toggle(m.id)}
                  className="h-5 w-5 shrink-0 accent-ink"
                />
                <span className="min-w-0 flex-1 break-words">{m.fact}</span>
                <span className="shrink-0 text-xs text-muted">{m.enabled === 0 ? "off" : "old"}</span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {items.length > 0 && (
          <button
            disabled={!doomed.length}
            onClick={async () => {
              await removeMemories(doomed.map((m) => m.id));
              onClose();
            }}
            className="h-11 rounded-full bg-danger px-4 font-semibold text-white disabled:opacity-40"
          >
            Delete selected ({doomed.length})
          </button>
        )}
        <button onClick={onClose} className="h-11 rounded-full px-4 hover:bg-snow">
          Close
        </button>
      </div>
    </div>
  );
}
