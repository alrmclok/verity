import type { Metadata } from "next";
import AppShell from "@/components/AppShell";
import SettingsView from "@/components/settings/SettingsView";
import ProfileSection from "@/components/settings/ProfileSection";
import AppearanceSection from "@/components/settings/AppearanceSection";
import DataSection from "@/components/settings/DataSection";

export const metadata: Metadata = { title: "Settings · Verity Chat" };

export default function SettingsPage() {
  return (
    <AppShell sidebar={false}>
      {/* v0.3 sections first; the v0.2 memory vault (SettingsView) stays exactly as it was below. */}
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-6">
        <ProfileSection />
        <AppearanceSection />
        <DataSection />
      </div>
      <SettingsView />
    </AppShell>
  );
}
