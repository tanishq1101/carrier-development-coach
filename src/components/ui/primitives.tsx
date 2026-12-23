import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import interview from "@/assets/stairs-interview.webp";
import jobs from "@/assets/stairs-jobs.webp";
import overview from "@/assets/stairs-overview.webp";
import plan from "@/assets/stairs-plan.webp";
import resume from "@/assets/stairs-resume.webp";
import skills from "@/assets/stairs-skills.webp";
import { Loader } from "@/components/stair-glyph";
import { LinkHint } from "./link-hint";

type Tone = "primary" | "brass" | "plain" | "quiet" | "danger";
const tone: Record<Tone, string> = {
  primary: "bg-dado text-on-dado hover:bg-dado-deep dark:hover:bg-[#1b6e5c]",
  brass: "bg-brass text-[#10231d] hover:brightness-95",
  plain: "border border-line bg-surface text-ink hover:border-soft",
  quiet: "text-ink hover:bg-sunk",
  danger: "border border-bad/50 text-bad hover:bg-bad-wash",
};
const size = { sm: "min-h-9 px-3 text-xs", md: "min-h-11 px-4 text-sm", lg: "min-h-13 px-6 text-base" };
const base = "inline-flex items-center justify-center gap-2 rounded-md font-semibold pressable disabled:cursor-not-allowed text-center";

type Look = { tone?: Tone; size?: keyof typeof size };

/** `busy` is for the button that was pressed: it shows the loader and can't be pressed twice. */
export function Button({ tone: t = "primary", size: s = "md", className, type = "button", busy = false, disabled, children, ...props }: ComponentProps<"button"> & Look & { busy?: boolean }) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={clsx(base, tone[t], size[s], busy ? "cursor-progress!" : "disabled:opacity-55", className)} {...props}>
      {busy && <Loader className="size-[1.35em] shrink-0" />}
      {children}
    </button>
  );
}

export function ButtonLink({ tone: t = "primary", size: s = "md", className, children, ...props }: ComponentProps<typeof Link> & Look) {
  return (
    <Link className={clsx(base, "relative overflow-hidden", tone[t], size[s], className)} {...props}>
      {children}
      <LinkHint />
    </Link>
  );
}

const ART = { overview, resume, skills, plan, jobs, interview };

/** The staircase, fading into whatever green sits to its left. The stage's own treads are the lit ones. */
export function StairArt({ art, priority }: { art: keyof typeof ART; priority?: boolean }) {
  return (
    <div className="absolute inset-y-0 right-0 w-full sm:w-3/4 lg:w-3/5" aria-hidden="true">
      <Image src={ART[art]} alt="" fill unoptimized priority={priority} className="object-cover object-[100%_62%]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--banner)_4%,color-mix(in_srgb,var(--banner)_72%,transparent)_34%,transparent_68%)] max-sm:bg-[color-mix(in_srgb,var(--banner)_80%,transparent)]" />
    </div>
  );
}

/** Every tab opens with this. `below` is a second row inside the same banner. */
export function PageHead({ title, children, action, art = "overview", below }: { title: string; children?: ReactNode; action?: ReactNode; art?: keyof typeof ART; below?: ReactNode }) {
  return (
    <header className="relative isolate mb-6 overflow-hidden rounded-lg bg-banner text-on-dado shadow-panel">
      <StairArt art={art} priority />
      <div className="relative flex min-h-44 flex-col items-start justify-end gap-5 p-6 sm:p-8">
        <div className="max-w-[56ch] sm:max-w-[min(56ch,62%)]">
          <h1 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.625rem)]">{title}</h1>
          {children && <p className="mt-2.5 text-on-dado/90">{children}</p>}
        </div>
        {action && <div className="text-ink">{action}</div>}
      </div>
      {below}
    </header>
  );
}

/** A block with a heading. */
export function Panel({ title, note, action, children, className, id }: { title?: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={clsx("rounded-lg border border-line/70 bg-surface p-5 shadow-panel sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <div>
            {title && <h2 className="text-[1.25rem]">{title}</h2>}
            {note && <p className="mt-1 text-sm text-soft">{note}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line px-6 py-10">
      <h2 className="text-[1.25rem]">{title}</h2>
      {children && <div className="mt-2 max-w-[58ch] text-soft">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const chip = {
  neutral: "bg-sunk text-ink",
  good: "bg-good-wash text-ink",
  warn: "bg-warn-wash text-ink",
  bad: "bg-bad-wash text-ink",
  outline: "border border-line text-soft",
};
export function Chip({ kind = "neutral", children, className }: { kind?: keyof typeof chip; children: ReactNode; className?: string }) {
  return <span className={clsx("inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium", chip[kind], className)}>{children}</span>;
}

export const inputStyle = "w-full rounded-md border border-line bg-surface px-3 py-2.5 text-ink placeholder:text-soft/75 focus-visible:outline-offset-0 aria-invalid:border-bad";

export function Field({ label, hint, error, htmlFor, children }: { label: string; hint?: ReactNode; error?: string; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-soft">{hint}</p>}
      {error && (
        <p className="mt-1.5 text-xs text-bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
