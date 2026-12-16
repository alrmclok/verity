// Verity: a small yellow smiley ball (unofficial fan drawing).
export default function VerityFace({
  size = 32,
  thinking = false,
}: {
  size?: number;
  thinking?: boolean;
}) {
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
