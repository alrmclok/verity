"use client";

import { useState } from "react";

/** Inline confirm used by the sidebar. Offers to remove the memories learned in that chat too. */
export default function DeleteChatDialog({
  memoryCount,
  onConfirm,
  onCancel,
}: {
  memoryCount: number;
  onConfirm: (alsoMemories: boolean) => void;
  onCancel: () => void;
}) {
  const [also, setAlso] = useState(false);
  return (
    <div className="w-full space-y-2">
      <p className="text-muted">Delete this chat?</p>
      {memoryCount > 0 && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-mist px-3 py-2">
          <input
            type="checkbox"
            checked={also}
            onChange={(e) => setAlso(e.target.checked)}
            className="h-5 w-5 shrink-0 accent-ink"
          />
          <span>
            Also delete {memoryCount} {memoryCount === 1 ? "memory" : "memories"} learned in this chat
          </span>
        </label>
      )}
      <div className="flex gap-2">
        <button onClick={() => onConfirm(also)} className="rounded-full bg-danger px-4 py-2 font-semibold text-white">
          Delete
        </button>
        <button onClick={onCancel} className="rounded-full px-4 py-2 hover:bg-mist">
          Cancel
        </button>
      </div>
    </div>
  );
}
