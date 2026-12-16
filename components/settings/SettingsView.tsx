"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { APP, VAULT } from "@/config/app";
import { db } from "@/lib/db";
import { addFactManual, getLearnMode, setLearnMode, wipeVault, type LearnMode } from "@/lib/vault";
import PendingFacts from "../PendingFacts";
import FactRow from "./FactRow";
import TidyUp from "./TidyUp";

const MODES: { value: LearnMode; title: string; hint: string }[] = [
  { value: "auto", title: "Auto-learn", hint: "Verity saves useful facts by itself." },
  { value: "ask", title: "Ask before saving", hint: "After a reply, you choose what gets saved." },
  { value: "off", title: "Off", hint: "Nothing is learned. Your saved facts are still used." },
];

const card = "rounded-2xl border border-line bg-snow p-4";

export default function SettingsView() {
  const memories = useLiveQuery(() => db.memories.orderBy("createdAt").reverse().toArray(), []);
  const titles = useLiveQuery(async () => {
    const map: Record<string, string> = {};
    await db.chats.each((c) => {
      map[c.id] = c.title;
    });
    return map;
  }, []);
  const mode = useLiveQuery(() => getLearnMode(), []) ?? "auto";

  const [newFact, setNewFact] = useState("");
  const [newCat, setNewCat] = useState<string>("about");
  const [note, setNote] = useState("");
  const [tidy, setTidy] = useState(false);
  const [wipe, setWipe] = useState(false);

  const total = memories?.length ?? 0;
  const enabled = memories?.filter((m) => m.enabled === 1).length ?? 0;

  function sourceOf(sourceChatId?: string): string | null {
    if (!sourceChatId) return "added by you";
    if (!titles) return null;
    return `learned in: ${titles[sourceChatId] ?? "a deleted chat"}`;
  }

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await addFactManual(newFact, newCat);
    if (res === "added") {
      setNewFact("");
      setNote("Added.");
    } else if (res === "duplicate") setNote("You already have a very similar memory.");
    else setNote("");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <h1 className="text-2xl font-bold">Memory vault</h1>

      <section className={`${card} bg-mist`} aria-label="Privacy">
        <p className="font-semibold">Privacy</p>
        <p className="mt-1 text-sm">
          Your memories are stored only in this browser. No database anywhere keeps them, and they are included
          in your backup file. To help Verity answer, up to {APP.maxVaultFacts} of your newest turned-on facts are
          sent to Google Gemini together with each message, and each message is checked there for new facts.
          So please don&apos;t put passwords, IDs, health or money details into chats or memories.
        </p>
      </section>

      <section className={card} aria-label="Learning">
        <p className="mb-2 font-semibold">Learning</p>
        <div className="space-y-2" role="radiogroup" aria-label="Learning mode">
          {MODES.map((o) => (
            <label
              key={o.value}
              className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 ${mode === o.value ? "border-ink bg-mist" : "border-line"}`}
            >
              <input
                type="radio"
                name="learnMode"
                checked={mode === o.value}
                onChange={() => setLearnMode(o.value)}
                className="mt-1 h-5 w-5 shrink-0 accent-ink"
              />
              <span>
                <span className="block font-semibold">{o.title}</span>
                <span className="block text-sm text-muted">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <PendingFacts />

      <section className={card} aria-label="Add a memory">
        <p className="mb-2 font-semibold">Add a memory</p>
        <form onSubmit={onAdd} className="flex flex-col gap-2 sm:flex-row">
          <input
            value={newFact}
            maxLength={APP.maxVaultFactChars}
            placeholder="e.g. Likes spicy ramen"
            aria-label="New memory"
            onChange={(e) => {
              setNewFact(e.target.value);
              setNote("");
            }}
            className="min-h-11 flex-1 rounded-xl border border-line px-3 text-base"
          />
          <select
            value={newCat}
            aria-label="Category"
            onChange={(e) => setNewCat(e.target.value)}
            className="min-h-11 rounded-xl border border-line bg-snow px-3"
          >
            {VAULT.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!newFact.trim()}
            className="h-11 rounded-full bg-sun px-5 font-semibold enabled:hover:bg-sun-deep disabled:opacity-40"
          >
            Add
          </button>
        </form>
        {note && (
          <p className="mt-2 text-sm text-muted" role="status">
            {note}
          </p>
        )}
      </section>

      <section aria-label="Your memories" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">
            Your memories <span className="font-normal text-muted">({total})</span>
          </p>
          <button
            onClick={() => setTidy((v) => !v)}
            disabled={total === 0}
            className="h-11 rounded-full border border-line bg-snow px-4 text-sm font-semibold hover:bg-mist disabled:opacity-40"
          >
            Tidy up
          </button>
        </div>

        {enabled > APP.maxVaultFacts && (
          <p className="text-sm text-muted">
            Only the newest {APP.maxVaultFacts} turned-on facts are sent to Verity. Turn off or delete older ones to
            make room.
          </p>
        )}

        {tidy && <TidyUp onClose={() => setTidy(false)} />}

        {memories && memories.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">
            Nothing saved yet. Chat with Verity, or add a memory above.
          </p>
        )}
        <ul className="space-y-2">
          {memories?.map((m) => <FactRow key={m.id} memory={m} source={sourceOf(m.sourceChatId)} />)}
        </ul>
      </section>

      <section className={`${card} border-danger/40`} aria-label="Danger zone">
        <p className="font-semibold">Wipe everything</p>
        <p className="mt-1 text-sm text-muted">Deletes every memory and waiting suggestion. Your chats stay.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {wipe ? (
            <>
              <span>Delete all {total} memories for good?</span>
              <button
                onClick={async () => {
                  await wipeVault();
                  setWipe(false);
                  setTidy(false);
                }}
                className="h-11 rounded-full bg-danger px-4 font-semibold text-white"
              >
                Yes, wipe all
              </button>
              <button onClick={() => setWipe(false)} className="h-11 rounded-full px-4 hover:bg-mist">
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setWipe(true)}
              disabled={total === 0}
              className="h-11 rounded-full border border-danger px-4 font-semibold text-danger hover:bg-mist disabled:opacity-40"
            >
              Wipe all memories
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
