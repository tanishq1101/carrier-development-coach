import type { ParsedResume } from "./resume-parser";
import { findRole, findSkill, impliedSkills, ROLES, type Role, type SkillCategory } from "./taxonomy";

/** Compares a person with a role, skill by skill, and says what to learn next and why. */

export type SkillState = "proven" | "listed" | "missing";
export type Tier = "core" | "useful" | "bonus";

export type SkillRow = {
  skill: string;
  category: SkillCategory;
  tier: Tier;
  state: SkillState;
  /** The line that proves it, when there is one. */
  proof: string | null;
  /** The named skill that shows this one, when this one is never written: PostgreSQL shows SQL. */
  via: string | null;
  /** Share of current listings for this role that name the skill, 0-100. Null when too few were read. */
  demand: number | null;
  /** Average interview score on this skill, when it has come up. */
  interview: number | null;
};

export type LearnStep = {
  skill: string;
  why: string;
  hours: number;
  weeks: number;
  link: string | null;
  project: string;
};

export type SkillsReport = {
  role: string;
  score: number;
  counts: { proven: number; listed: number; missing: number };
  rows: SkillRow[];
  path: LearnStep[];
  /** Other roles this person already fits, best first. */
  alternatives: { role: string; score: number }[];
  market: { listings: number; readAt: string } | null;
};

export type Market = { listings: number; readAt: string; share: Record<string, number> };

const TIER_WEIGHT: Record<Tier, number> = { core: 3, useful: 1.5, bonus: 0.5 };
const STATE_WEIGHT: Record<SkillState, number> = { proven: 1, listed: 0.6, missing: 0 };

function fit(role: Role, state: (s: string) => SkillState) {
  let got = 0;
  let total = 0;
  for (const tier of ["core", "useful"] as const)
    for (const s of role[tier]) {
      total += TIER_WEIGHT[tier];
      got += TIER_WEIGHT[tier] * STATE_WEIGHT[state(s)];
    }
  // Bonus skills can lift a score but never drag it down.
  got += role.bonus.reduce((n, s) => n + TIER_WEIGHT.bonus * STATE_WEIGHT[state(s)], 0);
  return Math.min(100, Math.round((100 * got) / total));
}

const PROJECT: Partial<Record<SkillCategory, (s: string) => string>> = {
  Languages: (s) => `Rebuild one small thing you already made, in ${s}, and publish the code.`,
  Frontend: (s) => `Build a three-screen app with ${s}, deploy it, and link it from your resume.`,
  Backend: (s) => `Build one service that uses ${s}, add tests, and write down how much load it handles.`,
  Data: (s) => `Take a public dataset, answer one real question with ${s}, and write up what you found.`,
  AI: (s) => `Train or adapt one small model with ${s}, measure it against a baseline, and report both numbers.`,
  Cloud: (s) => `Deploy a project you already have using ${s}, and record deploy time before and after.`,
  Quality: (s) => `Add ${s} to an existing project and note what it caught.`,
  Security: (s) => `Work through one practice lab on ${s} and write a one-page report of findings and fixes.`,
  Mobile: (s) => `Ship a two-screen app with ${s} and get five people to use it.`,
  Design: (s) => `Redesign one screen of an app you use, focusing on ${s}, and show before and after with your reasons.`,
  Product: (s) => `Write a two-page ${s} piece for a product you use, with numbers behind each choice.`,
  Marketing: (s) => `Run a small ${s} experiment for a club, shop or your own page, and report the numbers.`,
  Finance: (s) => `Analyse one listed company's latest annual report, focusing on ${s}, in a spreadsheet you can share.`,
  Operations: (s) => `Map one real process, apply ${s}, and measure time or cost before and after.`,
  People: (s) => `Volunteer to run ${s} for a club or community group, and record what changed.`,
  Health: (s) => `Ask to shadow or assist on ${s} for a shift, keep to your scope, and write down what you did and what you'd do next time.`,
  Engineering: (s) => `Work one small design or site problem through with ${s}: drawing, calculation, and a one-page note on your choices.`,
  Office: (s) => `Offer to run ${s} for a club, clinic or family business for two weeks, and record the time it saved.`,
  "Soft skills": (s) => `Pick one situation from the last year that shows ${s}. Write it as situation, action, result.`,
};

/** Skills the category's sentence doesn't suit. */
const OWN_PROJECT: Record<string, string> = {
  HTML: "Rebuild one page you like using only semantic HTML, then run it through the W3C validator until it passes.",
  CSS: "Rebuild one page you like with no CSS framework, and make it hold up from 320 pixels to a wide monitor.",
  "Responsive Design": "Take one page of yours and make it work at 320, 768 and 1440 pixels. Put before and after screenshots in the readme.",
  "Web Accessibility": "Use one of your sites with only the keyboard, then with a screen reader. Fix what breaks and list the fixes.",
  "Web Performance": "Run Lighthouse on one of your sites, fix the three slowest things, and record load time before and after.",
  "System Design": "Draw the design of an app you use, say what breaks first at a hundred times the users, and how you'd fix it.",
  "Object-Oriented Design": "Take one tangled file you wrote, split it into classes with one job each, and explain the split in the readme.",
  "Data Structures and Algorithms": "Solve 30 problems across arrays, hash maps, trees and graphs. Write one line on the trade-off in each.",
  Git: "Move one project to a public repository, work in branches with a pull request for each change, and write a clear readme.",
  "Code Review": "Review two open pull requests on a project you use, and leave comments that say why as well as what.",
  Debugging: "Fix one open bug in a project you use, and write down how you narrowed it down.",
  Agile: "Run one project in one-week sprints on a public board, and write what you changed after each week.",
  Jira: "Run one project for two weeks on a free Jira board, with estimates and a burndown you can show.",
  "Manual Testing": "Write 20 test cases for an app you use, run them, and file the bugs you find with steps to reproduce.",
  Linux: "Set up a small server yourself: users, firewall, a service that restarts on failure, and logs you can read.",
  Networking: "Trace what happens when your own site loads, from DNS to the response, and write it up with real output.",
  "App Store Release": "Take one small app through store review, and note every reason it was sent back.",
};

export function analyseSkills(input: {
  role: string;
  resume: ParsedResume | null;
  confirmed: string[];
  interview?: Record<string, number>;
  market?: Market | null;
  hoursPerWeek: number;
}): SkillsReport | null {
  const role = findRole(input.role);
  if (!role) return null;
  const own = new Map((input.resume?.skills ?? []).map((s) => [s.name, s]));
  const confirmed = new Set(input.confirmed);
  const interview = input.interview ?? {};
  // A skill shown in use is the better witness, so those go first.
  const implied = impliedSkills([...own.values()].sort((a, b) => Number(Boolean(b.proof.length)) - Number(Boolean(a.proof.length))).map((s) => s.name));
  const proofOf = (name: string) => own.get(name)?.proof[0] ?? own.get(implied.get(name) ?? "")?.proof[0] ?? null;
  const state = (name: string): SkillState => {
    if (proofOf(name) || (interview[name] ?? 0) >= 70) return "proven";
    return own.has(name) || confirmed.has(name) || implied.has(name) ? "listed" : "missing";
  };
  const market = input.market && input.market.listings >= 8 ? input.market : null;

  const rows: SkillRow[] = (["core", "useful", "bonus"] as const).flatMap((tier) =>
    role[tier].map((name) => ({
      skill: name,
      category: findSkill(name)!.category,
      tier,
      state: state(name),
      proof: proofOf(name),
      via: own.has(name) ? null : (implied.get(name) ?? null),
      demand: market ? Math.round(100 * (market.share[name] ?? 0)) : null,
      interview: interview[name] ?? null,
    })),
  );

  const urgency = (r: SkillRow) =>
    TIER_WEIGHT[r.tier] * 20 + (r.demand ?? 30) * 0.6 + (r.state === "missing" ? 15 : 0) - findSkill(r.skill)!.hours * 0.15;
  const pace = Math.max(1, input.hoursPerWeek);
  const path: LearnStep[] = rows
    .filter((r) => r.state !== "proven" && !(r.tier === "bonus" && r.state === "listed"))
    .sort((a, b) => urgency(b) - urgency(a))
    .slice(0, 6)
    .map((r) => {
      const skill = findSkill(r.skill)!;
      // Someone who already lists it needs a project to prove it, not the whole course.
      const hours = r.state === "listed" ? Math.max(3, Math.round(skill.hours * 0.3)) : skill.hours;
      const reasons = [
        r.tier === "core" ? `Core for a ${role.name}` : r.tier === "useful" ? `Often asked of a ${role.name}` : "Sets you apart",
        r.demand ? `named in ${r.demand}% of the listings we read` : null,
        r.state === "listed" ? "you list it but nothing on your resume shows it" : null,
        r.interview !== null && r.interview < 60 ? `you scored ${r.interview} on it in an interview` : null,
      ].filter(Boolean);
      return {
        skill: r.skill,
        why: `${reasons.join(", ")}.`,
        hours,
        weeks: Math.max(1, Math.ceil(hours / pace)),
        link: skill.learn ?? null,
        project: OWN_PROJECT[r.skill] ?? (PROJECT[skill.category] ?? ((s: string) => `Make one small thing that uses ${s}.`))(r.skill),
      };
    });

  const count = (s: SkillState) => rows.filter((r) => r.state === s && r.tier !== "bonus").length;
  return {
    role: role.name,
    score: fit(role, state),
    counts: { proven: count("proven"), listed: count("listed"), missing: count("missing") },
    rows,
    path,
    alternatives: ROLES.filter((r) => r !== role)
      .map((r) => ({ role: r.name, score: fit(r, state) }))
      .filter((r) => r.score >= 25)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3),
    market: market && { listings: market.listings, readAt: market.readAt },
  };
}
