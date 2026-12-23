import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Terms and privacy share this: what matters most first, then a contents list beside the full text. */
export function LegalPage({ title, updated, summary, sections }: { title: string; updated: string; summary: ReactNode; sections: LegalSection[] }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-[90rem] px-5 py-16 sm:px-8 lg:px-12">
        <h1 className="text-[clamp(2rem,1.4rem+2.4vw,3.25rem)]">{title}</h1>
        <p className="mt-3 text-sm text-soft">Last changed {updated}</p>
        <div className="mt-8 max-w-[68ch] border-t-[3px] border-brass pt-5 text-[1.1875rem]">{summary}</div>
        <div className="mt-12 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[17rem_minmax(0,68ch)]">
          <nav aria-label="On this page" className="rounded-lg bg-sunk p-5 text-sm lg:sticky lg:top-24">
            <h2 className="mb-2 text-base">On this page</h2>
            <ul>
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="block py-1 underline-offset-4 hover:underline">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid gap-10">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24 space-y-3 text-soft [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ul]:marker:text-brass">
                <h2 className="text-[1.375rem] text-ink">{s.title}</h2>
                {s.body}
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
