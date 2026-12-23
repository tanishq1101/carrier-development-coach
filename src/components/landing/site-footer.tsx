import Link from "next/link";
import { Logo, StageGlyph } from "@/components/stair-glyph";
import { LEGAL, brand } from "@/lib/brand";

const STAGES = ["Resume", "Skills", "Plan", "Jobs", "Interview"];
const COLUMNS = [
  {
    title: brand.name,
    links: [
      { label: "Ways to use it", href: "/#how" },
      { label: "Reviews", href: "/#reviews" },
      { label: "Questions", href: "/#questions" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Create account", href: "/sign-up" },
      { label: "Sign in", href: "/sign-in" },
      { label: "Leave a review", href: "/dashboard/settings#review" },
    ],
  },
  { title: "The small print", links: LEGAL },
];

const link = "inline-flex min-h-9 items-center gap-2.5 text-on-dado/85 underline-offset-4 hover:text-on-dado hover:underline";

export function SiteFooter() {
  return (
    <footer className="relative isolate z-20 overflow-hidden bg-dado-deep text-on-dado-soft">
      {/* The staircase again, seen from the ground floor. */}
      <Logo className="absolute -bottom-40 -right-28 -z-10 size-[34rem] opacity-[0.07] max-lg:hidden" post="currentColor" />
      <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-10 lg:grid-cols-[1.7fr_1fr_1fr_1fr_1fr]">
          <div className="max-lg:col-span-2">
            <Link href="/" className="pressable inline-flex items-center gap-2.5 text-[1.5rem] font-bold tracking-tight text-on-dado [font-stretch:118%]">
              <Logo className="size-9" />
              {brand.name}
            </Link>
            <p className="mt-4 max-w-[34ch] text-sm">Resume, skills, plan, jobs and interview practice in one account, with a coach who has read all of it.</p>
          </div>
          <nav aria-label="The five stages">
            <h2 className="mb-2 text-base text-on-dado">The five stages</h2>
            <ul className="text-sm">
              {STAGES.map((s, i) => (
                <li key={s}>
                  <Link href={`/#${s.toLowerCase()}`} className={link}>
                    <StageGlyph index={i} className="size-5" />
                    {s}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="mb-2 text-base text-on-dado">{c.title}</h2>
              <ul className="text-sm">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-12 max-w-[72ch] border-t border-on-dado/15 pt-6 text-xs">Scores and suggestions are estimates to help you prepare. They don&rsquo;t predict what an employer will decide.</p>
      </div>
    </footer>
  );
}
