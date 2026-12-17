"use client";

import { useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PWA } from "@/config/app";
import { db, getSetting, setSetting } from "@/lib/db";
import { getInstallState, promptInstall, subscribeInstall, type InstallState } from "@/lib/pwa";

const DAY_MS = 86400000;
const KEY = "installDismissedAt";

/** A small, dismissible "Install Verity Chat" card (v1.0). Shows once you have chatted a bit. */
export default function InstallPrompt() {
  const state = useSyncExternalStore(subscribeInstall, getInstallState, (): InstallState => "none");
  const ready = useLiveQuery(async () => {
    const messages = await db.messages.count();
    const dismissedAt = (await getSetting<number>(KEY)) ?? 0;
    return messages >= PWA.installAfterMessages && Date.now() - dismissedAt >= PWA.nagAfterDays * DAY_MS;
  }, []);

  if (state === "none" || !ready) return null;

  const later = () => setSetting(KEY, Date.now());

  return (
    <section
      aria-label="Install Verity Chat"
      className="fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-50 mx-auto max-w-md rounded-2xl border border-line bg-snow p-3 shadow-lg"
    >
      <p className="font-semibold">Install Verity Chat?</p>
      {state === "prompt" ? (
        <>
          <p className="mt-1 text-sm text-muted">Open it like an app from your home screen or desktop.</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={async () => {
                if ((await promptInstall()) !== "accepted") await later();
              }}
              className="h-11 rounded-full bg-sun px-5 font-semibold hover:bg-sun-deep"
            >
              Install
            </button>
            <button type="button" onClick={later} className="h-11 rounded-full px-4 hover:bg-mist">
              Not now
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">
            Tap the Share button in your browser, then &quot;Add to Home Screen&quot;.
          </p>
          <div className="mt-2">
            <button type="button" onClick={later} className="h-11 rounded-full px-4 font-semibold hover:bg-mist">
              Got it
            </button>
          </div>
        </>
      )}
    </section>
  );
}
