"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getSetting } from "@/lib/db";

/** Profile photo + name, read live from Dexie. Only ever used for display. */
export function useProfile() {
  return useLiveQuery(async () => {
    const [avatar, name] = await Promise.all([getSetting<string>("avatar"), getSetting<string>("profileName")]);
    return { avatar, name };
  }, []);
}

export default function UserAvatar({ size = 32 }: { size?: number }) {
  const profile = useProfile();
  const letter = (profile?.name?.trim()[0] ?? "Y").toUpperCase();
  const style = { width: size, height: size };

  if (profile?.avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={profile.avatar} alt="" style={style} className="shrink-0 rounded-full border border-line object-cover" />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: size * 0.45 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-sun font-bold text-[#0d0d0d]"
    >
      {letter}
    </span>
  );
}
