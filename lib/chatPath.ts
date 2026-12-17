/** "/chat/abc" gives "abc". Any other path gives null. */
export function chatIdFromPath(path: string | null | undefined): string | null {
  const m = path?.match(/^\/chat\/([^/?#]+)/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}
