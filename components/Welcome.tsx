"use client";

import { useRouter } from "next/navigation";
import { createChat } from "@/lib/chats";
import VerityFace from "./VerityFace";

export default function Welcome() {
  const router = useRouter();
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <VerityFace size={96} />
      <h1 className="mt-5 text-3xl font-bold">Hello, I&apos;m Verity!</h1>
      <p className="mt-2 max-w-sm text-muted">Your personal helper friend. I know everything. Mostly.</p>
      <button
        onClick={async () => router.push(`/chat/${await createChat()}`)}
        className="mt-6 rounded-full bg-sun px-6 py-3 text-lg font-semibold hover:bg-sun-deep"
      >
        Start chatting
      </button>
    </div>
  );
}
