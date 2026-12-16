import type { Metadata } from "next";
import AppShell from "@/components/AppShell";
import SettingsView from "@/components/settings/SettingsView";

export const metadata: Metadata = { title: "Settings · Verity Chat" };

export default function SettingsPage() {
  return (
    <AppShell sidebar={false}>
      <SettingsView />
    </AppShell>
  );
}
