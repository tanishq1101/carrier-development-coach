"use client";

import { Moon, Sun } from "lucide-react";

/** Runs before first paint, so the page never flashes the wrong theme. */
export const themeScript = `(()=>{try{const t=localStorage.getItem("theme");document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch{document.documentElement.dataset.theme="light"}})()`;

export function ThemeToggle({ className }: { className?: string }) {
  const flip = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private windows can refuse storage. The theme still changes for this visit.
    }
  };
  return (
    <button type="button" onClick={flip} aria-label="Switch between light and dark" className={className}>
      <Sun className="hidden size-5 dark:block" aria-hidden="true" />
      <Moon className="size-5 dark:hidden" aria-hidden="true" />
    </button>
  );
}
