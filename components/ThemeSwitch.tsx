"use client";

import { useEffect, useState } from "react";
import { getTheme, setTheme, THEME_EVENT, type Theme } from "@/lib/theme";

function useTheme() {
  const [theme, set] = useState<Theme>("system");
  useEffect(() => {
    const sync = () => set(getTheme());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    // "System" follows the OS live.
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onOs = () => getTheme() === "system" && setTheme("system");
    mq.addEventListener("change", onOs);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      mq.removeEventListener("change", onOs);
    };
  }, []);
  return theme;
}

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

/** Three-way switch for /settings. */
export function ThemeSwitch() {
  const theme = useTheme();
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-full border border-line bg-mist p-1">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={theme === o.value}
          onClick={() => setTheme(o.value)}
          className={`h-10 rounded-full px-4 text-sm font-semibold ${theme === o.value ? "bg-sun" : "hover:bg-snow"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** One-tap button for the sidebar: cycles Light, Dark, System. */
export function ThemeQuickButton() {
  const theme = useTheme();
  const next: Theme = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const icon = theme === "light" ? "☀️" : theme === "dark" ? "🌙" : "🖥️";
  return (
    <button
      onClick={() => setTheme(next)}
      aria-label={`Theme: ${theme}. Switch to ${next}.`}
      title={`Theme: ${theme}`}
      className="h-10 w-10 rounded-full border border-line hover:bg-mist"
    >
      {icon}
    </button>
  );
}
