// Tiny toast bus: any code (even outside React) calls toast(), <ToastHost /> shows it.
export type ToastKind = "info" | "error";
export type ToastDetail = { id: number; text: string; kind: ToastKind };

let counter = 0;

export function toast(text: string, kind: ToastKind = "info") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastDetail>("verity-toast", { detail: { id: ++counter, text, kind } }));
}
