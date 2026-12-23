import { AlertTriangle, CheckCircle2, CircleDashed } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Climb } from "@/components/landing/climb";
import { Reviews } from "@/components/landing/reviews";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { TryLine } from "@/components/landing/try-line";
import { Ways } from "@/components/landing/ways";
import { StageGlyph } from "@/components/stair-glyph";
import { ButtonLink } from "@/components/ui/primitives";
import { brand } from "@/lib/brand";
import { databaseReady } from "@/server/db";
import { publicReviews } from "@/server/services/review";

// Approving a review happens in the database, so the page looks again every ten minutes.
export const revalidate = 600;

async function approvedReviews() {
  if (!databaseReady) return [];
  try {
    return await publicReviews();
  } catch (err) {
    // The page is worth showing without them.
    console.error("[reviews]", err);
    return [];
  }
}

function Step({ index, name, title, children, example }: { index: number; name: string; title: string; children: ReactNode; example: ReactNode }) {
  return (
    <section id={name.toLowerCase()} data-section="stages" data-at={(index + 0.5) / 5} data-stage={index} className="flex flex-col justify-center py-14 lg:min-h-[94dvh] lg:py-20">
      <p className="flex items-center gap-3 font-semibold text-link">
        <StageGlyph index={index} className="size-9 text-dado dark:text-on-dado-soft" />
        {name}
      </p>
      <h2 className="mt-3 text-[clamp(1.75rem,1.2rem+2vw,2.75rem)]">{title}</h2>
      <p className="mt-4 max-w-[52ch] text-soft">{children}</p>
      <div className="mt-7 max-w-xl">{example}</div>
    </section>
  );
}

const Example = ({ children }: { children: ReactNode }) => (
  <figure className="rounded-lg border border-line/70 bg-surface shadow-panel">
    <div className="p-4 sm:p-5">{children}</div>
    <figcaption className="border-t border-line px-4 py-2 text-xs text-soft sm:px-5">Example with made-up data</figcaption>
  </figure>
);

const QUESTIONS: [string, ReactNode][] = [
  ["Does it need AI to work?", "No. Scoring, skill gaps, job matching, interview questions and marking all have built-in versions that give the same answer every time. With an AI key connected, feedback gets more detailed, and the app labels which kind you’re reading."],
  ["Is the secure interview proctored?", "Not by a person, and no browser can fully stop cheating. It runs in full screen, shows one question at a time with a server-side clock, and records when you leave the window, paste text or open a second tab. Those signals appear in your report. Your camera preview stays on your device and is never recorded or uploaded."],
  ["Where do the jobs come from?", "From the careers pages of selected employers, plus public feeds from Himalayas, Remotive, Jobicy and, for German-speaking countries, Arbeitnow. That covers office and tech work best, so each search also links to your country’s own job board where we know it. Every listing links to its source, and when a source is down the page says so."],
  ["Does it help with money for training?", "Yes. The Funding tab lists official schemes in seven countries: paid internships, funded courses, grants and loans. Each says what you get, who can have it, and links to the page that decides. We don’t take a cut or apply for you."],
  ["Who can see my resume?", <>Nobody else on {brand.name}. If this site has an AI model connected, your resume text is sent to that provider to write feedback, and never to anyone else. You can download everything we store or delete the whole account from Settings. <Link href="/privacy" className="prose-link">Privacy policy</Link></>],
];

export default async function Landing() {
  const reviews = await approvedReviews();
  return (
    <>
      <SiteHeader />
      <main id="main">
        <Climb>
          <div className="px-5 sm:px-8 lg:pl-12 lg:pr-10 xl:pl-[max(3rem,calc((100vw-90rem)/2+3rem))]">
            <section data-section="" data-at="0" data-stage="-1" className="flex flex-col justify-center py-12 lg:min-h-[calc(100dvh-67px)] lg:py-16">
              <h1 className="display text-[clamp(2.75rem,1.4rem+5.4vw,5.75rem)]">Careers are climbed in circles.</h1>
              <p className="mt-7 max-w-[46ch] text-[1.1875rem] text-soft">
                Fix the resume, close the gaps, find the job, survive the interview. Then you&rsquo;re back at the resume, one floor higher. {brand.name} keeps all of it in one place, with a coach who has read everything.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <ButtonLink href="/sign-up" size="lg">
                  Start with your resume
                </ButtonLink>
                <ButtonLink href="#resume" size="lg" tone="plain">
                  See the five stages
                </ButtonLink>
              </div>
            </section>

            <Step index={0} name="Resume" title="Find out what the software sees" example={<TryLine />}>
              Upload a PDF or Word file. You get a score out of 100 from ten checks, the exact line behind every lost point, and a rewrite for each weak bullet. Missing facts are left as blanks for you to fill. Nothing is invented.
            </Step>

            <Step
              index={1}
              name="Skills"
              title="Proven, only claimed, or missing"
              example={
                <Example>
                  <ul className="divide-y divide-line text-sm">
                    {(
                      [
                        [CheckCircle2, "text-good", "SQL", "Proven", "“Cut the weekly report from 6 hours to 20 minutes using SQL”"],
                        [AlertTriangle, "text-warn", "Power BI", "Only listed", "In your skills section, but no line shows you using it"],
                        [CircleDashed, "text-bad", "Statistics", "Missing", "Core for a data analyst, about 50 hours"],
                      ] as const
                    ).map(([Icon, tint, skill, state, why]) => (
                      <li key={skill} className="grid grid-cols-[1.25rem_1fr] gap-x-3 py-3 first:pt-0 last:pb-0">
                        <Icon className={`mt-0.5 size-5 ${tint}`} aria-hidden="true" />
                        <p>
                          <span className="font-semibold">{skill}</span> <span className="text-soft">{state}</span>
                          <span className="block text-soft">{why}</span>
                        </p>
                      </li>
                    ))}
                  </ul>
                </Example>
              }
            >
              Pick the role you want. Each skill it needs is checked against what your resume shows you doing, what you scored in interviews, and how often live job ads ask for it.
            </Step>

            <Step
              index={2}
              name="Plan"
              title="A to-do list that ticks itself off"
              example={
                <Example>
                  <ol className="space-y-3 text-sm">
                    {[
                      ["Add months to your job dates", "30 min", true],
                      ["Put a number in 5 more bullets", "2 hours", false],
                      ["Learn and use Power BI", "6 hours", false],
                    ].map(([task, time, done]) => (
                      <li key={String(task)} className="flex items-baseline gap-3">
                        <span className={`size-4 shrink-0 translate-y-0.5 rounded-sm border ${done ? "border-good bg-good" : "border-soft"}`} aria-hidden="true" />
                        <span className={`grow ${done ? "text-soft line-through" : ""}`}>{task}</span>
                        <span className="text-soft">{time}</span>
                      </li>
                    ))}
                  </ol>
                </Example>
              }
            >
              Every fix and every gap becomes a task with a time beside it, ordered by how much it helps. Upload a better resume and the tasks it solves are closed for you. If a problem comes back, so does the task.
            </Step>

            <Step
              index={3}
              name="Jobs"
              title="Read the ad the way a recruiter would"
              example={
                <Example>
                  <p className="font-semibold">Data Analyst, remote</p>
                  <dl className="mt-3 grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-x-3 gap-y-2 text-sm">
                    {(
                      [
                        ["Hard skills", 72],
                        ["Experience", 100],
                        ["Background", 75],
                        ["Wording", 48],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k} className="contents">
                        <dt className="text-soft">{k}</dt>
                        <dd className="h-2 overflow-hidden rounded-sm bg-sunk" aria-hidden="true">
                          <div className="h-full rounded-r-sm bg-dado dark:bg-link" style={{ width: `${v}%` }} />
                        </dd>
                        <dd className="tabular text-right font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </Example>
              }
            >
              Live listings, sorted by how well you fit each one. Open a job for the must-haves you&rsquo;re missing, the edits to make before you apply, a draft cover letter from your own results, and a warning if the ad&rsquo;s wording is loaded.
            </Step>

            <Step
              index={4}
              name="Interview"
              title="Practise under real conditions"
              example={
                <Example>
                  <p className="text-sm text-soft">David, tech lead</p>
                  <p className="mt-1 text-[1.1875rem] font-semibold leading-snug">A query that joins orders to customers returns more rows than there are orders. What happened, and how do you check?</p>
                  <p className="tabular mt-4 text-sm text-soft">2:30 to answer, by voice or typing</p>
                </Example>
              }
            >
              Questions come from the job you&rsquo;re chasing, your weakest skills and lines you wrote on your own resume. Practice mode gives feedback after each answer. Secure mode works like the real thing: full screen, one attempt, a clock that doesn&rsquo;t stop.
            </Step>

            <section data-section="stages" data-at="1" data-stage="5" className="flex flex-col justify-center py-16 lg:min-h-dvh lg:py-20">
              <h2 className="display text-[clamp(2.25rem,1.3rem+3.8vw,4.25rem)]">Same view, one floor up.</h2>
              <p className="mt-6 max-w-[48ch] text-[1.1875rem] text-soft">
                Close the cycle and your scores are kept. What the interview exposed goes into the next plan, the next resume shows what you learned, and you can see how far you&rsquo;ve climbed since the first time round.
              </p>
              <div className="mt-8">
                <ButtonLink href="/sign-up" size="lg">
                  Create your account
                </ButtonLink>
              </div>
            </section>
          </div>
        </Climb>

        <Ways />
        <Reviews reviews={reviews} />

        <section id="questions" data-section="questions" className="relative z-20 border-t-[3px] border-brass bg-dado text-on-dado">
          <div className="mx-auto grid max-w-[90rem] gap-x-16 gap-y-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:px-12">
            <h2 className="text-[clamp(1.75rem,1.2rem+2vw,2.75rem)]">Before you sign up</h2>
            <dl className="divide-y divide-on-dado/20">
              {QUESTIONS.map(([q, a]) => (
                <div key={q} className="py-6 first:pt-0 last:pb-0 [&_.prose-link]:text-on-dado">
                  <dt className="text-[1.1875rem] font-semibold">{q}</dt>
                  <dd className="mt-2 max-w-[68ch] text-on-dado/85">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
