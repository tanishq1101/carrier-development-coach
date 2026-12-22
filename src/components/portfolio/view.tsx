import { Logo } from "@/components/stair-glyph";
import type { PortfolioContent } from "@/server/engines/portfolio";

export type PublicContent = Omit<PortfolioContent, "showEmail">;

/** The page visitors see. The editor shows the same component as a preview. */
export function PortfolioView({ content: c }: { content: PublicContent }) {
  const entries = (title: string, items: PortfolioContent["projects"]) =>
    items.length > 0 && (
      <section className="grid gap-x-10 gap-y-5 border-t border-line py-9 md:grid-cols-[10rem_1fr]">
        <h2 className="text-[1.25rem]">{title}</h2>
        <ul className="grid gap-7">
          {items.map((e, i) => (
            <li key={i}>
              <h3 className="text-[1.0625rem] [font-stretch:104%]">{e.title || e.org}</h3>
              <p className="text-sm text-soft">{[e.title ? e.org : "", e.when].filter(Boolean).join(", ")}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-brass">
                {e.points.map((p, k) => (
                  <li key={k}>{p}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <div className="[overflow-wrap:anywhere]">
      <header className="relative overflow-hidden bg-dado text-on-dado">
        <Logo className="absolute -right-16 -top-16 size-80 opacity-15" />
        <div className="relative mx-auto max-w-4xl px-5 pb-12 pt-16 sm:px-8 sm:pt-24">
          <h1 className="display text-[clamp(2.25rem,1.4rem+4vw,4.5rem)]">{c.name}</h1>
          <p className="mt-4 text-[1.25rem]">{c.headline}</p>
          {c.location && <p className="mt-1 text-on-dado-soft">{c.location}</p>}
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            {c.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer nofollow ugc" className="underline underline-offset-4">
                  {l.label}
                </a>
              </li>
            ))}
            {c.email && (
              <li>
                <a href={`mailto:${c.email}`} className="underline underline-offset-4">
                  {c.email}
                </a>
              </li>
            )}
          </ul>
        </div>
        <div className="h-[3px] bg-brass" />
      </header>
      <div className="mx-auto max-w-4xl px-5 pb-16 sm:px-8">
        {c.about && <p className="max-w-[62ch] whitespace-pre-line py-9 text-[1.1875rem]">{c.about}</p>}
        {entries("Projects", c.projects)}
        {entries("Experience", c.experience)}
        {c.skills.length > 0 && (
          <section className="grid gap-x-10 gap-y-4 border-t border-line py-9 md:grid-cols-[10rem_1fr]">
            <h2 className="text-[1.25rem]">Skills</h2>
            <p>{c.skills.join(", ")}</p>
          </section>
        )}
        {c.education.length > 0 && (
          <section className="grid gap-x-10 gap-y-4 border-t border-line py-9 md:grid-cols-[10rem_1fr]">
            <h2 className="text-[1.25rem]">Education</h2>
            <ul className="grid gap-3">
              {c.education.map((e, i) => (
                <li key={i}>
                  <p className="font-semibold">{e.degree || e.school}</p>
                  <p className="text-sm text-soft">{[e.degree ? e.school : "", e.year].filter(Boolean).join(", ")}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
