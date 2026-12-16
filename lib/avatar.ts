import { AVATAR } from "@/config/app";

export class AvatarError extends Error {}

const OK_DATA_URL = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

/** Used by the importer: only our own output format, and small. */
export function isValidAvatarDataUrl(v: unknown): v is string {
  return typeof v === "string" && v.length < 400_000 && OK_DATA_URL.test(v);
}

/** Center-crops to a square, shrinks to AVATAR.size, returns a small WebP data URL (JPEG fallback). */
export async function processAvatar(file: File): Promise<string> {
  if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
    throw new AvatarError("SVG files are not supported. Use a normal photo (JPG, PNG, WebP).");
  }
  if (!(AVATAR.accept as readonly string[]).includes(file.type)) {
    throw new AvatarError("That doesn't look like a supported image. Try JPG, PNG or WebP.");
  }
  if (file.size > AVATAR.maxInputMB * 1024 * 1024) {
    throw new AvatarError(`That file is too big (max ${AVATAR.maxInputMB} MB).`);
  }

  let bmp: ImageBitmap;
  try {
    // "from-image" applies the EXIF rotation so phone photos aren't sideways.
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new AvatarError("Couldn't read that image. Try another one.");
  }

  try {
    const side = Math.min(bmp.width, bmp.height);
    const sx = (bmp.width - side) / 2;
    const sy = (bmp.height - side) / 2;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = AVATAR.size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new AvatarError("Your browser can't process images here.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, sx, sy, side, side, 0, 0, AVATAR.size, AVATAR.size);

    let url = canvas.toDataURL("image/webp", AVATAR.quality);
    // Older Safari silently returns PNG for webp; use JPEG so the file stays small.
    if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", AVATAR.quality);
    return url;
  } finally {
    bmp.close();
  }
}
