"use client";

import { useState } from "react";
import { APP, VAULT } from "@/config/app";
import type { Memory } from "@/lib/db";
import { removeMemory, setEnabled, updateMemory } from "@/lib/vault";

export default function FactRow({ memory: m, source }: { memory: Memory; source: string | null }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.fact);
  const [cat, setCat] = useState(m.category);
  const [confirm, setConfirm] = useState(false);
  const on = m.enabled === 1;

  async function save() {
    await updateMemory(m.id, draft, cat);
    setEditing(false);
  }

  return (
    <li className="rounded-2xl border border-line bg-snow p-3">
      <div className="flex items-start gap-3">
        <button
          role="switch"
          aria-checked={on}
          aria-label={on ? "Turn this memory off" : "Turn this memory on"}
          onClick={() => setEnabled(m.id, !on)}
          className="flex h-11 w-14 shrink-0 items-center justify-center"
        >
          <span className={`relative h-7 w-12 rounded-full transition-colors ${on ? "bg-sun-deep" : "bg-line"}`}>
            <span
              className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-snow shadow transition-transform ${on ? "translate-x-5" : "translate-x-0"}`}
            />
          </span>
        </button>

        <div className={`min-w-0 flex-1 ${on ? "" : "opacity-60"}`}>
          {editing ? (
            <div className="space-y-2">
              <input
                autoFocus
                value={draft}
                maxLength={APP.maxVaultFactChars}
                aria-label="Memory text"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") save();
                  if (e.key === "Escape") setEditing(false);
                }}
                className="min-h-11 w-full rounded-xl border border-line px-3 text-base"
              />
              <select
                value={cat}
                aria-label="Category"
                onChange={(e) => setCat(e.target.value)}
                className="min-h-11 rounded-xl border border-line bg-snow px-3"
              >
                {VAULT.categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <p className="break-words py-2.5">{m.fact}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                <span className="rounded-full bg-mist px-2 py-0.5">{m.category}</span>
                {source && <span className="break-all">{source}</span>}
                <span>
                  {new Date(m.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-end gap-2 text-sm">
        {editing ? (
          <>
            <button onClick={save} className="h-11 rounded-full bg-sun px-4 font-semibold hover:bg-sun-deep">
              Save
            </button>
            <button
              onClick={() => {
                setDraft(m.fact);
                setCat(m.category);
                setEditing(false);
              }}
              className="h-11 rounded-full px-4 hover:bg-mist"
            >
              Cancel
            </button>
          </>
        ) : confirm ? (
          <>
            <span className="text-muted">Delete this memory?</span>
            <button onClick={() => removeMemory(m.id)} className="h-11 rounded-full bg-danger px-4 font-semibold text-white">
              Delete
            </button>
            <button onClick={() => setConfirm(false)} className="h-11 rounded-full px-4 hover:bg-mist">
              Cancel
            </button>
          </>
        ) : (
          <>
            <button onClick={() => setEditing(true)} className="h-11 rounded-full border border-line px-4 hover:bg-mist">
              Edit
            </button>
            <button onClick={() => setConfirm(true)} className="h-11 rounded-full border border-line px-4 text-danger hover:bg-mist">
              Delete
            </button>
          </>
        )}
      </div>
    </li>
  );
}
