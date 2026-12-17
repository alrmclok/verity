"use client";

import { useEffect, useState } from "react";
import { PWA } from "@/config/app";

/**
 * Registers the service worker (production only, so dev never gets stuck on cached files) and shows
 * a small "updated, reload" bar when a new version takes over while the app is open.
 */
export default function PwaRegister() {
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    // A first-ever install also fires "controllerchange"; only a REPLACEMENT counts as an update.
    const hadController = !!navigator.serviceWorker.controller;
    const onChange = () => {
      if (hadController) setUpdated(true);
    };
    navigator.serviceWorker.addEventListener("controllerchange", onChange);

    let reg: ServiceWorkerRegistration | undefined;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((r) => {
        reg = r;
      })
      .catch(() => {
        /* no service worker: the app still works, it just is not installable */
      });

    // Installed apps can stay open for days: look for a new version when you come back to them.
    let lastCheck = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastCheck < PWA.updateCheckMinutes * 60000) return;
      lastCheck = Date.now();
      reg?.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onChange);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!updated) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-2 rounded-2xl border border-line bg-snow p-3 shadow-lg"
    >
      <p className="flex-1 text-sm font-semibold">Verity Chat was updated.</p>
      <button
        type="button"
        onClick={() => location.reload()}
        className="h-11 rounded-full bg-sun px-4 font-semibold hover:bg-sun-deep"
      >
        Reload
      </button>
      <button type="button" onClick={() => setUpdated(false)} className="h-11 rounded-full px-3 text-sm hover:bg-mist">
        Later
      </button>
    </div>
  );
}
