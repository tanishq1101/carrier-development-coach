"use client";

import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Place, TreadState } from "@/components/scene/tower";
import { useTower } from "@/components/scene/use-tower";
import { Logo, StageGlyph } from "@/components/stair-glyph";
import { ButtonLink } from "@/components/ui/primitives";

const STAGES = ["Resume", "Skills", "Plan", "Jobs", "Interview"] as const;
type Stop = [(typeof STAGES)[number], string];

const WAYS: { who: string; start: string; route: Stop[] }[] = [
  {
    who: "Looking for a first job",
    start: "You have projects and coursework, and no idea how they read to a recruiter.",
    route: [
      ["Resume", "Upload what you have. Weak lines get a rewrite, with blanks for the numbers only you know."],
      ["Skills", "See which skills your resume shows, and which it only lists."],
      ["Plan", "Work through the gaps in the hours a week you can spare."],
    ],
  },
  {
    who: "Moving to a different kind of work",
    start: "You need to know what carries over and what you’d have to learn.",
    route: [
      ["Skills", "Pick the new role and compare it with the resume you already have."],
      ["Plan", "Each missing skill becomes a task with a time beside it."],
      ["Resume", "Upload again once you’ve used the skill. The tasks it solves close themselves."],
    ],
  },
  {
    who: "Applying a lot and hearing nothing",
    start: "You want to know if the problem is the resume, the match, or both.",
    route: [
      ["Resume", "Ten checks, with the exact line behind each lost point."],
      ["Jobs", "Paste an ad you didn’t hear back from. See the must-haves you’re missing and what to edit."],
      ["Jobs", "Draft a cover letter from your own results, and track where each application stands."],
    ],
  },
  {
    who: "Interview in a few days",
    start: "There’s no time to start from the beginning, so don’t.",
    route: [
      ["Jobs", "Paste the ad you’re interviewing for."],
      ["Interview", "Practise questions that lean on that ad, with feedback after each answer."],
      ["Interview", "Then one run in secure mode: full screen, one attempt, a clock that doesn’t stop."],
    ],
  },
];

const TREADS = 6;

/** The treads a route covers, in walking order. Two stops on one stage share its flight. */
function treadsOf(route: Stop[]) {
  const flights = [...new Set(route.map(([s]) => STAGES.indexOf(s)))];
  const path = flights.flatMap((f) => Array.from({ length: TREADS }, (_, k) => f * TREADS + k));
  const states = Array.from({ length: STAGES.length * TREADS }, (_, i): TreadState => (path.includes(i) ? "now" : "open"));
  return { path, states };
}

/** Four routes through the app, walked on the model. These are ours, not customer stories, and the page says so. */
export function Ways() {
  const [way, setWay] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLLIElement | null)[]>([]);
  const onPlace = useCallback((at: Place[]) => {
    const box = canvas.current;
    if (!box) return;
    at.forEach((p, i) => {
      const el = labels.current[i];
      if (!el) return;
      const half = el.offsetWidth / 2 + 4;
      el.style.transform = `translate(${Math.min(box.clientWidth - half, Math.max(half, p.x)).toFixed(1)}px, ${Math.max(el.offsetHeight, p.y).toFixed(1)}px) translate(-50%, -100%)`;
    });
  }, []);
  const { tower, state } = useTower(canvas, { onPlace });
  const { route } = WAYS[way];

  useEffect(() => {
    if (!tower) return;
    const { path, states } = treadsOf(WAYS[way].route);
    tower.setTreads(states, true);
    tower.walk(path);
  }, [tower, way]);

  return (
    <section id="how" data-section="how" className="relative z-20 border-t border-line bg-wall">
      <div className="mx-auto grid max-w-[90rem] gap-x-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:px-12 lg:py-28">
        <div className="max-w-[60ch] lg:col-start-1">
          <h2 className="text-[clamp(1.75rem,1.2rem+2vw,2.75rem)]">You don&rsquo;t have to start at the bottom</h2>
          <p className="mt-4 text-soft">Pick what sounds like you and watch the order we&rsquo;d take the stages in. These are suggested routes, not customer stories.</p>
        </div>

        <div aria-hidden="true" className="relative mt-6 h-[20rem] sm:h-[26rem] lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:h-[min(40rem,calc(100dvh-8rem))]">
          {state === "none" && <Logo className="absolute inset-0 m-auto size-72 text-dado dark:text-on-dado-soft" />}
          <canvas ref={canvas} className={clsx("absolute inset-0 size-full transition-opacity duration-700", state === "ready" ? "opacity-100" : "opacity-0")} />
          <ul className={clsx("pointer-events-none transition-opacity duration-500", state === "ready" ? "opacity-100" : "opacity-0")}>
            {STAGES.map((s, i) => {
              const stops = route.flatMap(([name], n) => (name === s ? [n + 1] : []));
              return (
                <li
                  key={s}
                  ref={(el) => void (labels.current[i] = el)}
                  className={clsx(
                    "absolute left-0 top-0 whitespace-nowrap rounded-md text-sm font-semibold transition-colors duration-300 will-change-transform",
                    stops.length ? "z-10 bg-dado px-3 py-1.5 text-on-dado shadow-panel" : "bg-wall/85 px-2 py-0.5 text-soft",
                  )}
                >
                  {stops.length > 0 && <span className="tabular mr-1.5 text-brass">{stops.join(" and ")}</span>}
                  {s}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-8 lg:col-start-1 lg:mt-10">
          <div className="border-t border-line">
            {WAYS.map((w, i) => (
              <details key={w.who} name="way" open={i === way} onToggle={(e) => e.currentTarget.open && setWay(i)} className="group border-b border-line">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                  <h3 className="text-[1.25rem] text-soft transition-colors group-open:text-ink group-hover:text-ink">{w.who}</h3>
                  <ChevronDown className="size-5 shrink-0 text-soft transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="pb-7">
                  <p className="max-w-[52ch] text-soft">{w.start}</p>
                  <ol className="mt-6 grid gap-6">
                    {w.route.map(([stage, text], n) => (
                      <li key={n} className="relative grid grid-cols-[2.75rem_1fr] gap-x-4">
                        {n < w.route.length - 1 && <span aria-hidden="true" className="absolute -bottom-6 left-[1.375rem] top-11 w-0.5 -translate-x-1/2 bg-brass" />}
                        <StageGlyph index={STAGES.indexOf(stage)} className="size-11 text-dado dark:text-on-dado-soft" />
                        <div>
                          <p className="font-semibold">{stage}</p>
                          <p className="mt-0.5 max-w-[52ch] text-soft">{text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </details>
            ))}
          </div>
          <ButtonLink href="/sign-up" size="lg" className="mt-10">
            Create your account
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
