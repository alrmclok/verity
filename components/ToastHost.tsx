"use client";

import { useEffect, useState } from "react";
import type { ToastDetail } from "@/lib/toast";

export default function ToastHost() {
  const [items, setItems] = useState<ToastDetail[]>([]);

  useEffect(() => {
    const on = (e: Event) => {
      const t = (e as CustomEvent<ToastDetail>).detail;
      setItems((cur) => [...cur.slice(-2), t]);
      window.setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== t.id)), t.kind === "error" ? 6000 : 2200);
    };
    window.addEventListener("verity-toast", on);
    return () => window.removeEventListener("verity-toast", on);
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={`pointer-events-auto max-w-sm rounded-full border px-4 py-2 text-sm font-semibold shadow-md ${
            t.kind === "error" ? "border-danger bg-snow text-danger" : "border-line bg-snow"
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
