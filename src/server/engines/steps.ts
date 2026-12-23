import type { AtsReport } from "./ats";
import { TASKS_PER_CYCLE } from "./cycle";
import type { SkillsReport } from "./skills-gap";

/**
 * The steps inside each stage, in the order to do them. Every state is worked out from saved results,
 * so a step can't be ticked by hand and can come undone when a new result says so.
 */

export type Step = {
  title: string;
  detail: string;
  state: "done" | "now" | "later";
  href: string;
  /** Doing this one is what completes the stage. */
  closes?: boolean;
};
type Draft = Omit<Step, "state"> & { done: boolean };

const order = (steps: Draft[]): Step[] => {
  const now = steps.findIndex((s) => !s.done);
  return steps.map(({ done, ...s }, i) => ({ ...s, state: done ? "done" : i === now ? "now" : "later" }));
};
const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The score at which engines/ats.ts calls a resume a pass, as long as nothing critical is left. */
export const PASS = 80;
export const INTERVIEW_TARGET = 70;

export function resumeSteps(ats: AtsReport | null): Step[] {
  const first = ats?.issues.filter((i) => i.severity === "critical").length ?? 0;
  const weak = ats?.bullets.filter((b) => b.rewrite).length ?? 0;
  return order([
    { title: "Add your resume", detail: ats ? `Read and scored: ${ats.score} out of 100` : "PDF, Word or pasted text", done: ats !== null, href: "#add", closes: true },
    { title: "Fix what blocks it", detail: !ats ? "The problems that get a resume skipped" : first ? `${n(first, "problem")} marked “Fix first”` : "Nothing is blocking it", done: ats !== null && first === 0, href: "#fixes" },
    { title: "Strengthen weak lines", detail: !ats ? "A rewrite for each line that undersells you" : weak ? `${n(weak, "line has", "lines have")} a rewrite ready` : "No weak lines left", done: ats !== null && weak === 0, href: weak ? "#lines" : "#fixes" },
    { title: `Reach ${PASS}`, detail: !ats || ats.score >= PASS ? "The score where we call it ready to send" : `${PASS - ats.score} to go. Upload the new version to check`, done: (ats?.score ?? 0) >= PASS, href: "#add" },
  ]);
}

export function skillsSteps(f: { role: string | null; hasResume: boolean; report: SkillsReport | null; stale: boolean }): Step[] {
  const core = f.report?.rows.filter((r) => r.tier === "core") ?? [];
  const claimed = core.filter((r) => r.state === "listed").length;
  const missing = core.filter((r) => r.state === "missing").length;
  return order([
    { title: "Pick the role", detail: f.role ?? "The job you want next", done: f.role !== null, href: f.hasResume ? "#compare" : "/dashboard/settings" },
    { title: "Compare your resume", detail: !f.hasResume ? "Needs your resume first" : f.stale ? "Your resume is newer than this check" : f.report ? `${f.report.score}% fit` : "Takes a few seconds", done: f.report !== null && !f.stale, href: f.hasResume ? "#compare" : "/dashboard/resume", closes: true },
    { title: "Prove what you claim", detail: !f.report ? "Show each core skill in a line of work" : claimed ? `${n(claimed, "core skill")} listed with nothing behind ${claimed === 1 ? "it" : "them"}` : "Every core skill you list has proof", done: f.report !== null && claimed === 0, href: "#core" },
    { title: "Close the core gaps", detail: !f.report ? "Learn what the role can’t do without" : missing ? `${n(missing, "core skill")} missing` : "No core skill is missing", done: f.report !== null && missing === 0, href: "#core" },
  ]);
}

export function planSteps(f: { total: number; done: number; rescored: boolean }): Step[] {
  return order([
    { title: "Get your tasks", detail: f.total ? `${n(f.total, "task")} from your results` : "They come from your resume and skill check", done: f.total > 0, href: f.total ? "#week" : "/dashboard/resume" },
    { title: "Finish the first one", detail: "Start at the top. It helps the most", done: f.done > 0, href: "#week" },
    { title: `Finish ${TASKS_PER_CYCLE}`, detail: `${Math.min(f.done, TASKS_PER_CYCLE)} of ${TASKS_PER_CYCLE} so far`, done: f.done >= TASKS_PER_CYCLE, href: "#week", closes: true },
    { title: "Score the new resume", detail: f.rescored ? "Scored since your last finished task" : "Put the work in it and see the number move", done: f.rescored, href: "/dashboard/resume#add" },
  ]);
}

export function jobsSteps(f: { tracked: number; letters: number; applied: number; replies: number }): Step[] {
  return order([
    { title: "Save a job", detail: f.tracked ? `${n(f.tracked, "job")} in your tracker` : "Search, then compare it with your resume", done: f.tracked > 0, href: "/dashboard/jobs#results" },
    { title: "Tailor and write", detail: f.letters ? `${n(f.letters, "cover letter")} drafted` : "Open a saved job, fix its gaps, draft the letter", done: f.letters > 0, href: "/dashboard/jobs?view=tracker" },
    { title: "Send it", detail: f.applied ? `Applied to ${n(f.applied, "job")} this cycle` : "Mark it as applied once it’s gone", done: f.applied > 0, href: "/dashboard/jobs?view=tracker", closes: true },
    { title: "Hear back", detail: f.replies ? `${n(f.replies, "reply", "replies")} so far` : "Move it to Interview when they answer", done: f.replies > 0, href: "/dashboard/jobs?view=tracker" },
  ]);
}

export function interviewSteps(f: { finished: number; best: number | null; secure: number }): Step[] {
  const best = f.best ?? 0;
  return order([
    { title: "Practise once", detail: f.finished ? `${n(f.finished, "interview")} finished` : "Feedback after every answer", done: f.finished > 0, href: "#setup", closes: true },
    { title: `Score ${INTERVIEW_TARGET} or more`, detail: f.finished ? `Your best is ${best}` : "Go again on the answers that lost points", done: best >= INTERVIEW_TARGET, href: "#setup" },
    { title: "Take one in secure mode", detail: f.secure ? `${n(f.secure, "secure run")} finished` : "Full screen, one attempt, a running clock", done: f.secure > 0, href: "#setup" },
  ]);
}
