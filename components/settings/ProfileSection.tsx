"use client";

import { useRef, useState } from "react";
import { AVATAR } from "@/config/app";
import { processAvatar } from "@/lib/avatar";
import { db, setSetting } from "@/lib/db";
import { toast } from "@/lib/toast";
import UserAvatar, { useProfile } from "../UserAvatar";

export default function ProfileSection() {
  const profile = useProfile();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState<string | null>(null);

  async function onFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      await setSetting("avatar", await processAvatar(file));
      toast("Profile photo saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't use that image.", "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const shownName = name ?? profile?.name ?? "";

  return (
    <section className="rounded-2xl border border-line bg-snow p-4">
      <h2 className="text-lg font-bold">Your profile</h2>
      <div className="mt-3 flex items-center gap-4">
        <UserAvatar size={72} />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => input.current?.click()}
            disabled={busy}
            className="h-11 rounded-full bg-sun px-5 font-semibold hover:bg-sun-deep disabled:opacity-40"
          >
            {profile?.avatar ? "Change photo" : "Upload photo"}
          </button>
          {profile?.avatar && (
            <button
              onClick={async () => {
                await db.settings.delete("avatar");
                toast("Photo removed");
              }}
              className="h-11 rounded-full border border-line px-5 font-semibold hover:bg-mist"
            >
              Remove
            </button>
          )}
          <input
            ref={input}
            type="file"
            accept={AVATAR.accept.join(",")}
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>
      </div>

      <label className="mt-4 block text-sm font-semibold" htmlFor="profile-name">
        Your name (only used for the letter on your picture)
      </label>
      <input
        id="profile-name"
        value={shownName}
        maxLength={AVATAR.maxNameChars}
        onChange={(e) => setName(e.target.value)}
        onBlur={async () => {
          if (name === null) return;
          await setSetting("profileName", name.trim());
          setName(null);
        }}
        className="mt-1 h-11 w-full max-w-xs rounded-xl border border-line bg-mist px-3"
      />

      <p className="mt-3 text-xs text-muted">
        Your photo is shrunk to {AVATAR.size}×{AVATAR.size} on this device and stored only in this browser.
        It is never sent to the server or to Verity: he can&apos;t see it. It is included in your backup file.
      </p>
    </section>
  );
}
