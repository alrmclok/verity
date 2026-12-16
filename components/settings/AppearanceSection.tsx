"use client";

import { ThemeSwitch } from "../ThemeSwitch";

export default function AppearanceSection() {
  return (
    <section className="rounded-2xl border border-line bg-snow p-4">
      <h2 className="text-lg font-bold">Appearance</h2>
      <p className="mb-3 mt-1 text-sm text-muted">&quot;System&quot; follows your device.</p>
      <ThemeSwitch />
    </section>
  );
}
