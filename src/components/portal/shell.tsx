"use client";

import { useClerk } from "@clerk/nextjs";
import clsx from "clsx";
import { BriefcaseBusiness, Check, HandCoins, LayoutDashboard, LogOut, Menu, MessageSquareText, Search, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CoachChat } from "@/components/coach/chat";
import { Loader, Logo, StageGlyph } from "@/components/stair-glyph";
import { ThemeToggle } from "@/components/theme";
import { LinkHint } from "@/components/ui/link-hint";
import { LEGAL, brand } from "@/lib/brand";
import { TABS, tabFor, type Tab } from "@/lib/tabs";
import { STAGES, type StageStatus } from "@/server/engines/cycle";
import { CommandMenu } from "./command-menu";

const ICONS: Partial<Record<Tab["id"], typeof Settings>> = { overview: LayoutDashboard, coach: MessageSquareText, funding: HandCoins, portfolio: BriefcaseBusiness, settings: Settings };

type Props = { user: { name: string; contact: string | null }; cycle: { number: number; stages: StageStatus[] }; children: ReactNode };

const STAGE_TABS = TABS.filter((t) => t.stage);
const OTHER_TABS = TABS.filter((t) => !t.stage && t.id !== "overview");

function NavLink({ tab, active, state, onNavigate }: { tab: Tab; active: boolean; state?: StageStatus["state"]; onNavigate?: () => void }) {
  const Icon = ICONS[tab.id];
  const index = tab.stage ? STAGES.indexOf(tab.stage) : -1;
  return (
    <Link
      href={tab.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={clsx("pressable relative flex min-h-11 items-center gap-3 overflow-hidden rounded-md px-3 text-sm font-medium", active ? "bg-on-dado text-[#10231d]" : "text-on-dado/90 hover:bg-dado-deep")}
    >
      {index >= 0 && <StageGlyph index={index} className={clsx("size-6 shrink-0", active ? "text-[#0e4f41]" : "text-on-dado")} />}
      {Icon && <Icon className={clsx("mx-0.5 size-5 shrink-0", active ? "text-[#0e4f41]" : "text-on-dado-soft")} aria-hidden="true" />}
      <span className="grow">{tab.label}</span>
      {state === "done" && <Check className="size-4 shrink-0" aria-label="Done this cycle" />}
      {state === "current" && (
        <span className={clsx("rounded-sm px-1.5 py-0.5 text-xs", active ? "bg-brass text-[#10231d]" : "bg-brass text-[#10231d]")}>Now</span>
      )}
      <LinkHint />
    </Link>
  );
}

function SignOut({ className, label }: { className: string; label?: boolean }) {
  const clerk = useClerk();
  const [busy, setBusy] = useState(false);
  const leave = () => {
    setBusy(true);
    // A full load, so nothing from the account stays in memory on a shared computer.
    // Clerk would go to the home page as well, unless it is given something else to do.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    void clerk.signOut(() => window.location.assign("/")).catch(() => setBusy(false));
  };
  return (
    <button type="button" onClick={leave} disabled={busy} aria-busy={busy || undefined} aria-label="Sign out" title="Sign out" className={className}>
      {busy ? <Loader className="size-4.5" /> : <LogOut className="size-4.5" aria-hidden="true" />}
      {label && (busy ? "Signing out" : "Sign out")}
    </button>
  );
}

export function PortalShell({ user, cycle, children }: Props) {
  const pathname = usePathname();
  const tab = tabFor(pathname);
  const [coach, setCoach] = useState(false);
  const [menu, setMenu] = useState(false);
  const [command, setCommand] = useState(false);
  const coachButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const state = (t: Tab) => cycle.stages.find((s) => s.id === t.stage)?.state;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommand((c) => !c);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!coach) return;
    drawer.current?.querySelector("textarea")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]")) return;
      setCoach(false);
      coachButton.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [coach]);

  const nav = (close?: () => void) => (
    <nav aria-label="Tabs" className="grid gap-5">
      <NavLink tab={TABS[0]} active={tab.id === "overview"} onNavigate={close} />
      <div>
        <p className="mb-1.5 px-3 text-xs text-on-dado-soft">Cycle {cycle.number}</p>
        <div className="grid gap-0.5">
          {STAGE_TABS.map((t) => (
            <NavLink key={t.id} tab={t} active={tab.id === t.id} state={state(t)} onNavigate={close} />
          ))}
        </div>
      </div>
      <div className="grid gap-0.5 border-t border-on-dado/20 pt-4">
        {OTHER_TABS.map((t) => (
          <NavLink key={t.id} tab={t} active={tab.id === t.id} onNavigate={close} />
        ))}
      </div>
    </nav>
  );

  const coachOpen = coach && tab.id !== "coach";
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 isolate hidden h-dvh flex-col overflow-y-auto border-r-[3px] border-brass bg-[linear-gradient(180deg,var(--dado),var(--banner))] px-3 py-5 text-on-dado lg:flex">
        <Link href="/dashboard" className="mb-7 flex items-center gap-2.5 px-3 text-[1.25rem] font-bold tracking-tight [font-stretch:118%]">
          <Logo className="size-8" />
          {brand.name}
        </Link>
        {nav()}
        <div className="mt-auto flex items-center gap-1 pt-6">
          <div className="min-w-0 grow px-3">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-on-dado-soft">{user.contact}</p>
          </div>
          <SignOut className="grid size-10 place-items-center rounded-md hover:bg-dado-deep" />
        </div>
      </aside>

      <div className={clsx("flex min-w-0 flex-col transition-[padding] duration-200", coachOpen && "2xl:pr-[26rem]")}>
        <header className="sticky top-0 z-30 border-b border-line bg-wall/95 backdrop-blur-sm max-lg:border-b-[3px] max-lg:border-brass max-lg:bg-dado max-lg:text-on-dado">
          <div className="flex h-14 items-center gap-1 px-4 sm:px-6 lg:px-10">
            <Link href="/dashboard" className="mr-2 flex items-center gap-2 font-bold lg:hidden" aria-label={`${brand.name} overview`}>
              <Logo className="size-7" />
            </Link>
            <p className="grow truncate font-semibold lg:font-normal lg:text-soft">
              <span className="lg:hidden">{tab.label}</span>
              <span className="hidden text-sm lg:inline">{tab.hint}</span>
            </p>
            <button type="button" onClick={() => setCommand(true)} className="flex min-h-10 items-center gap-2 rounded-md px-2.5 text-sm hover:bg-sunk max-lg:hover:bg-dado-deep">
              <Search className="size-4.5" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Go to</span>
              <kbd className="hidden rounded-sm border border-line px-1.5 text-xs text-soft lg:inline">Ctrl K</kbd>
            </button>
            <ThemeToggle className="grid size-10 place-items-center rounded-md hover:bg-sunk max-lg:hidden" />
            {tab.id !== "coach" && (
              <button ref={coachButton} type="button" onClick={() => setCoach(!coach)} aria-expanded={coach} aria-controls="coach" className="flex min-h-10 items-center gap-2 rounded-md bg-brass px-3 text-sm font-semibold text-[#10231d] hover:brightness-95">
                <MessageSquareText className="size-4.5" aria-hidden="true" />
                Coach
              </button>
            )}
            <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-md hover:bg-dado-deep lg:hidden">
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[76rem] grow px-4 pb-10 pt-8 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-[76rem] flex-wrap gap-x-5 gap-y-1 px-4 pb-24 text-xs text-soft sm:px-6 lg:px-10 lg:pb-6">
          {LEGAL.map((l) => (
            <Link key={l.href} href={l.href} className="underline-offset-4 hover:underline">
              {l.label}
            </Link>
          ))}
        </footer>
      </div>

      <nav aria-label="Stages" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {STAGE_TABS.map((t) => {
          const active = tab.id === t.id;
          return (
            <Link key={t.id} href={t.href} aria-current={active ? "page" : undefined} className={clsx("pressable relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs", active ? "font-semibold text-ink" : "text-soft")}>
              <StageGlyph index={STAGES.indexOf(t.stage!)} className="size-6 text-dado dark:text-on-dado-soft" />
              {t.label}
              <LinkHint />
            </Link>
          );
        })}
      </nav>

      <MobileMenu open={menu} onClose={() => setMenu(false)}>
        {nav(() => setMenu(false))}
        <div className="mt-6 flex items-center justify-between border-t border-on-dado/20 pt-4">
          <ThemeToggle className="grid size-11 place-items-center rounded-md hover:bg-dado-deep" />
          <SignOut label className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold hover:bg-dado-deep" />
        </div>
      </MobileMenu>

      {coachOpen && (
        <aside id="coach" ref={drawer} aria-label="Coach" className="fixed inset-x-0 bottom-0 top-14 z-40 flex animate-drawer flex-col border-l border-line bg-surface shadow-[-12px_0_40px_-20px_rgb(8_21_17/0.5)] sm:left-auto sm:top-0 sm:w-[26rem]">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 sm:px-5">
            <h2 className="text-[1.125rem]">Coach</h2>
            <button type="button" onClick={() => setCoach(false)} aria-label="Close coach" className="grid size-10 place-items-center rounded-md hover:bg-sunk">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <CoachChat key={tab.id} tab={tab.id} className="grow" />
        </aside>
      )}
      <CommandMenu open={command} onClose={() => setCommand(false)} onCoach={() => setCoach(true)} />
    </div>
  );
}

function MobileMenu({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()} aria-label="Menu" className="ml-auto h-dvh [--from:100%_0] max-h-none w-72 max-w-[85vw] overflow-y-auto bg-dado p-4 text-on-dado">
      <div className="mb-4 flex justify-end">
        <button type="button" onClick={onClose} aria-label="Close menu" className="grid size-11 place-items-center rounded-md hover:bg-dado-deep">
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
