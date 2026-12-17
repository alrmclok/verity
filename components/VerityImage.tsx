"use client";

import { useEffect, useState } from "react";
import { CHAT_IMAGE_BY_ID } from "@/config/verityImages";
import VerityFace from "./VerityFace";
import { X } from "lucide-react";

/** One of Verity's premade pictures inside a reply. Tap to enlarge. Missing file: the SVG face + caption. */
export default function VerityImage({ id }: { id: string }) {
  const img = CHAT_IMAGE_BY_ID[id];
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!img) return null;

  if (failed) {
    return (
      <div className="flex items-center gap-3 text-sm text-muted">
        <VerityFace size={64} />
        <span>{img.alt} (picture not found)</span>
      </div>
    );
  }

  return (
    <>
      <button onClick={() => setOpen(true)} aria-label={`Enlarge picture: ${img.alt}`} className="block w-fit rounded-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img.file}
          alt={img.alt}
          className="max-h-72 max-w-full rounded-xl border border-line object-contain"
          onError={() => setFailed(true)}
          onLoad={() => window.dispatchEvent(new Event("verity-media-loaded"))}
        />
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={img.alt}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.file} alt={img.alt} className="max-h-full max-w-full rounded-xl object-contain" />
          <button
            aria-label="Close picture"
            className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] inline-flex h-11 w-11 items-center justify-center rounded-full bg-snow"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
