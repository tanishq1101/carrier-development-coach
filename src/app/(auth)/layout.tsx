import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/stair-glyph";
import { ThemeToggle } from "@/components/theme";
import { brand } from "@/lib/brand";

/** The painted wall again: whitewash above, green below, and the form hung across the line. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid min-h-dvh grid-rows-[auto_1fr] overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 top-[58%] border-t-[3px] border-brass bg-dado" aria-hidden="true" />
      <header className="relative flex items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[1.25rem] font-bold tracking-tight [font-stretch:118%]">
          <Logo className="size-8 text-dado dark:text-on-dado-soft" />
          {brand.name}
        </Link>
        <ThemeToggle className="grid size-11 place-items-center rounded-md hover:bg-sunk" />
      </header>
      <main id="main" className="relative grid place-items-center px-5 pb-16 pt-6">
        <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6 shadow-[0_18px_50px_-18px_rgb(8_21_17/0.45)] sm:p-9">{children}</div>
      </main>
    </div>
  );
}
