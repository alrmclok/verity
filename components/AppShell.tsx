"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Menu } from "lucide-react";
import { chatIdFromPath } from "@/lib/chatPath";
import Sidebar from "./Sidebar";
import BackupReminder from "./BackupReminder";
import VerityFace from "./VerityFace";
import ToastHost from "./ToastHost";
import Shortcuts from "./Shortcuts";
import ExportChatButton from "./ExportChatButton";
import InstallPrompt from "./InstallPrompt";

/**
 * The page frame. Pages choose whether they want the sidebar:
 *   <AppShell>                    chat pages (sidebar + drawer on mobile)
 *   <AppShell sidebar={false}>    plain pages (about, settings)
 */
export default function AppShell({
  children,
  sidebar = true,
}: {
  children: React.ReactNode;
  sidebar?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // v1.0: on /chat/<id> the Export button knows which chat it belongs to.
  const chatId = chatIdFromPath(usePathname());

  if (!sidebar) {
    return (
      <div className="flex h-dvh flex-col">
        <header className="flex items-center gap-3 border-b border-line bg-snow px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-semibold hover:bg-mist"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to chat</span>
          </Link>
        </header>
        <main className="calm-scroll flex-1 overflow-y-auto">{children}</main>
        <ToastHost />
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="hidden w-72 shrink-0 border-r border-line md:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-40 md:hidden ${open ? "" : "pointer-events-none"}`}>
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          aria-hidden={!open}
          className={`absolute inset-y-0 left-0 w-[85%] max-w-xs shadow-xl transition-transform ${open ? "translate-x-0" : "-translate-x-full"}`}
        >
          <Sidebar onNavigate={() => setOpen(false)} />
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line bg-snow px-2 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] md:hidden">
          <button
            aria-label="Open chats"
            onClick={() => setOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-mist"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <VerityFace size={26} />
          <span className="font-bold">Verity</span>
          {chatId && (
            <div className="ml-auto">
              <ExportChatButton chatId={chatId} />
            </div>
          )}
        </header>
        <main className="relative min-h-0 flex-1">
          {children}
          {chatId && (
            <div className="absolute right-5 top-3 z-10 hidden md:block">
              <ExportChatButton chatId={chatId} />
            </div>
          )}
        </main>
      </div>

      <BackupReminder />
      <InstallPrompt />
      <ToastHost />
      <Shortcuts />
    </div>
  );
}
