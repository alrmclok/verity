"use client";

import { useRef, useState } from "react";
import { exportBackup } from "@/lib/backup";
import {
  ImportError,
  mergeBackup,
  parseBackupFile,
  replaceWithBackup,
  type ParsedBackup,
} from "@/lib/importBackup";
import { toast } from "@/lib/toast";

export default function DataSection() {
  const input = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedBackup | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [busy, setBusy] = useState(false);

  async function pick(file?: File) {
    if (!file) return;
    try {
      setParsed(await parseBackupFile(file));
      setConfirmReplace(false);
    } catch (e) {
      setParsed(null);
      toast(e instanceof ImportError ? e.message : "Couldn't read that file.", "error");
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  async function run(mode: "merge" | "replace") {
    if (!parsed) return;
    setBusy(true);
    try {
      const r = mode === "merge" ? await mergeBackup(parsed) : await replaceWithBackup(parsed);
      toast(`Imported ${r.chats} chats, ${r.messages} messages, ${r.memories} memories`);
      setParsed(null);
      setConfirmReplace(false);
    } catch {
      toast("Import failed. Nothing was changed.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-snow p-4">
      <h2 className="text-lg font-bold">Backup</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => exportBackup()} className="h-11 rounded-full border border-line px-5 font-semibold hover:bg-mist">
          Export backup
        </button>
        <button onClick={() => input.current?.click()} className="h-11 rounded-full border border-line px-5 font-semibold hover:bg-mist">
          Import backup…
        </button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>

      {parsed && (
        <div className="mt-4 rounded-xl border border-line bg-mist p-3 text-sm">
          <p className="font-semibold">Found in this file:</p>
          <p className="mt-1">
            {parsed.chats.length} chats · {parsed.messages.length} messages · {parsed.memories.length} memories
            {parsed.settings.some((s) => s.key === "avatar") ? " · profile photo" : ""}
          </p>
          {parsed.skipped > 0 && <p className="mt-1 text-muted">{parsed.skipped} broken items will be skipped.</p>}

          {confirmReplace ? (
            <div className="mt-3">
              <p className="text-danger">Replace deletes everything currently in this browser first. Sure?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button disabled={busy} onClick={() => run("replace")} className="h-11 rounded-full border border-danger px-5 font-semibold text-danger">
                  Yes, replace everything
                </button>
                <button onClick={() => setConfirmReplace(false)} className="h-11 rounded-full border border-line px-5 font-semibold">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <button disabled={busy} onClick={() => run("merge")} className="h-11 rounded-full bg-sun px-5 font-semibold hover:bg-sun-deep">
                Merge (keep what I have)
              </button>
              <button onClick={() => setConfirmReplace(true)} className="h-11 rounded-full border border-line px-5 font-semibold hover:bg-snow">
                Replace…
              </button>
              <button onClick={() => setParsed(null)} className="h-11 rounded-full px-4 text-muted underline">
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
