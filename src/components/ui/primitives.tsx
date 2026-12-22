import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Tone = "primary" | "brass" | "plain" | "quiet" | "danger";
const tone: Record<Tone, string> = {
  primary: "bg-dado text-on-dado hover:bg-dado-deep dark:hover:bg-[#1b6e5c]",
  brass: "bg-brass text-[#10231d] hover:brightness-95",
  plain: "border border-line bg-surface text-ink hover:border-soft",
  quiet: "text-ink hover:bg-sunk",
  danger: "border border-bad/50 text-bad hover:bg-bad-wash",
};
const size = { sm: "min-h-9 px-3 text-xs", md: "min-h-11 px-4 text-sm", lg: "min-h-13 px-6 text-base" };
const base = "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:opacity-55 disabled:cursor-not-allowed text-center";

type Look = { tone?: Tone; size?: keyof typeof size };

export function Button({ tone: t = "primary", size: s = "md", className, type = "button", ...props }: ComponentProps<"button"> & Look) {
  return <button type={type} className={clsx(base, tone[t], size[s], className)} {...props} />;
}

export function ButtonLink({ tone: t = "primary", size: s = "md", className, ...props }: ComponentProps<typeof Link> & Look) {
  return <Link className={clsx(base, tone[t], size[s], className)} {...props} />;
}

export function PageHead({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="max-w-[62ch]">
        <h1 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)]">{title}</h1>
        {children && <p className="mt-2 text-soft">{children}</p>}
      </div>
      {action}
    </header>
  );
}

/** A block with a heading. Deliberately no shadow: panels are separated by the wall colour. */
export function Panel({ title, note, action, children, className, id }: { title?: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={clsx("rounded-lg border border-line bg-surface p-5 sm:p-6", className)}>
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
