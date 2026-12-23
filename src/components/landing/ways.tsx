import { StageGlyph } from "@/components/stair-glyph";
import { ButtonLink } from "@/components/ui/primitives";

const STAGE = { Resume: 0, Skills: 1, Plan: 2, Jobs: 3, Interview: 4 } as const;
type Stop = [keyof typeof STAGE, string];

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

/** Four routes through the app. These are ours, not customer stories, and the page says so. */
export function Ways() {
  return (
    <section id="how" data-section="how" className="relative z-20 border-t border-line bg-wall">
      <div className="mx-auto max-w-[90rem] px-5 py-20 sm:px-8 lg:px-12">
        <div className="max-w-[60ch]">
          <h2 className="text-[clamp(1.75rem,1.2rem+2vw,2.75rem)]">You don&rsquo;t have to start at the bottom</h2>
          <p className="mt-4 text-soft">Four situations people arrive in, and the order we&rsquo;d take the stages in each. These are suggested routes, not customer stories.</p>
        </div>
        <ul className="mt-12 divide-y divide-line border-y border-line">
          {WAYS.map((w) => (
            <li key={w.who} className="grid gap-x-14 gap-y-7 py-10 lg:grid-cols-[1fr_2.4fr]">
              <div>
                <h3 className="text-[1.375rem]">{w.who}</h3>
                <p className="mt-2 max-w-[40ch] text-soft">{w.start}</p>
              </div>
              <ol className="grid gap-7 md:grid-cols-3 md:gap-0">
                {w.route.map(([stage, text], i) => (
                  <li key={i} className="relative grid grid-cols-[3rem_1fr] gap-x-4 md:block md:pr-8">
                    {/* The rail joins one stop to the next: down the side on a phone, across on a wider screen. */}
                    {i < w.route.length - 1 && <span aria-hidden="true" className="absolute -bottom-7 left-6 top-12 w-0.5 -translate-x-1/2 bg-brass md:bottom-auto md:left-14 md:right-2 md:top-6 md:h-0.5 md:w-auto md:-translate-y-1/2 md:translate-x-0" />}
                    <StageGlyph index={STAGE[stage]} className="size-12 text-dado dark:text-on-dado-soft" />
                    <div className="md:mt-4">
                      <p className="font-semibold">{stage}</p>
                      <p className="mt-1 text-sm text-soft">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
        <ButtonLink href="/sign-up" size="lg" className="mt-10">
          Create your account
        </ButtonLink>
      </div>
    </section>
  );
}
