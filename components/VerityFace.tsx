"use client";

import { useEffect, useState } from "react";
import { SPRITES } from "@/config/verityImages";

// Verity's avatar. Uses the sprites in public/images/verity (idle, and speak while a reply streams).
// If a sprite file is missing it falls back to the small yellow smiley SVG (unofficial fan drawing).

// Remembers broken sprite paths for the whole session, so a missing file is requested only once.
const missing = new Set<string>();

function Svg({ size, thinking }: { size: number; thinking: boolean }) {
  const eyeY = thinking ? 17 : 19;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="Verity" className="shrink-0">
      <circle cx="20" cy="20" r="18" fill="#ffd21f" stroke="#16181d" strokeWidth="2" />
      <ellipse cx="14" cy={eyeY} rx="2.2" ry="3" fill="#16181d" />
      <ellipse cx="26" cy={eyeY} rx="2.2" ry="3" fill="#16181d" />
      {thinking ? (
        <line x1="14" y1="27" x2="26" y2="27" stroke="#16181d" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M12 25 Q20 33 28 25" fill="none" stroke="#16181d" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function VerityFace({
  size = 32,
  thinking = false,
  speaking = false,
}: {
  size?: number;
  thinking?: boolean;
  speaking?: boolean;
}) {
  const [, bump] = useState(0);
  const [open, setOpen] = useState(false); // mouth frame while speaking

  useEffect(() => {
    if (!speaking) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(true); // no flapping, just the speaking sprite
      return;
    }
    const t = window.setInterval(() => setOpen((v) => !v), SPRITES.talkMs);
    return () => window.clearInterval(t);
  }, [speaking]);

  let src: string = speaking && open ? SPRITES.speak : SPRITES.idle;
  if (missing.has(src)) src = SPRITES.idle;
  if (missing.has(src)) return <Svg size={size} thinking={thinking} />;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="Verity"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain"
      draggable={false}
      onError={() => {
        missing.add(src);
        bump((n) => n + 1);
      }}
    />
  );
}
