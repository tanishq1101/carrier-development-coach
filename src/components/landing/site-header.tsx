"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/stair-glyph";
import { ThemeToggle } from "@/components/theme";
import { ButtonLink } from "@/components/ui/primitives";
import { LinkHint } from "@/components/ui/link-hint";
import { LEGAL, brand } from "@/lib/brand";

/** `section` matches data-section on the home page, which is how the bar knows where you are. */
const LINKS = [
  { section: "stages", href: "/#resume", label: "The five stages" },
  { section: "how", href: "/#how", label: "Ways to use it" },
  { section: "reviews", href: "/#reviews", label: "Reviews" },
  { section: "questions", href: "/#questions", label: "Questions" },
];

export function SiteHeader() {
  const [here, setHere] = useState("");
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();

  useEffect(() => {
    // A thin band across the middle of the window. Whichever section crosses it is the one being read.
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setHere((e.target as HTMLElement).dataset.section ?? "");
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    document.querySelectorAll("[data-section]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-dado text-on-dado">
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-1 px-5 sm:px-8 lg:px-12">
        <Link href="/" className="pressable mr-auto flex items-center gap-2.5 text-[1.25rem] font-bold tracking-tight [font-stretch:118%]">
          <Logo className="size-8" />
          {brand.name}
        </Link>
        <nav aria-label="Main" className="mr-4 hidden h-full lg:flex">
          {LINKS.map((l) => (
            <Link key={l.section} href={l.href} aria-current={here === l.section ? "true" : undefined} className="group relative flex items-center px-3.5 text-sm font-semibold text-on-dado/85 transition-colors hover:text-on-dado aria-[current]:text-on-dado">
              {l.label}
              <span aria-hidden="true" className="absolute inset-x-3.5 bottom-3.5 h-[3px] origin-left scale-x-0 bg-brass transition-transform duration-200 group-hover:scale-x-100 group-aria-[current]:scale-x-100" />
            </Link>
          ))}
        </nav>
        <ThemeToggle className="grid size-11 place-items-center rounded-md hover:bg-dado-deep" />
        <Link href="/sign-in" className="pressable relative grid min-h-11 place-items-center overflow-hidden whitespace-nowrap rounded-md px-3 text-sm font-semibold hover:bg-dado-deep">
          Sign in
          <LinkHint />
        </Link>
        <ButtonLink href="/sign-up" tone="brass" className="ml-2 max-sm:hidden">
          Create account
        </ButtonLink>
        <button type="button" onClick={() => menu.current?.showModal()} aria-label="Open menu" className="-mr-2 grid size-11 place-items-center rounded-md hover:bg-dado-deep lg:hidden">
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div className="h-[3px] bg-brass" />

      <dialog ref={menu} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && close()} className="ml-auto h-dvh max-h-none w-80 max-w-[88vw] overflow-y-auto border-l-[3px] border-brass bg-dado p-5 text-on-dado [--from:100%_0]">
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={close} aria-label="Close menu" className="-mr-2 grid size-11 place-items-center rounded-md hover:bg-dado-deep">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Main" className="grid">
          {LINKS.map((l) => (
            <Link key={l.section} href={l.href} onClick={close} className="pressable flex min-h-13 items-center border-b border-on-dado/20 text-[1.1875rem] font-semibold">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 grid gap-2">
          <ButtonLink href="/sign-up" tone="brass" size="lg">
            Create account
          </ButtonLink>
          <Link href="/sign-in" className="pressable relative grid min-h-13 place-items-center overflow-hidden rounded-md border border-on-dado/35 font-semibold hover:bg-dado-deep">
            Sign in
            <LinkHint />
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-5 text-sm text-on-dado-soft">
          {LEGAL.map((l) => (
            <Link key={l.href} href={l.href} onClick={close} className="grid min-h-11 place-items-center underline-offset-4 hover:underline">
              {l.label}
            </Link>
          ))}
        </div>
      </dialog>
    </header>
  );
}
