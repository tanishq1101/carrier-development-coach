/** The five stages, how each one is judged complete, and what to do next. */

export const STAGES = ["resume", "skills", "plan", "jobs", "interview"] as const;
export type StageId = (typeof STAGES)[number];

/** Facts read from the database for the current cycle. */
export type CycleFacts = {
  targetRole: string | null;
  atsScore: number | null;
  /** The latest score from an earlier cycle, for comparison. */
  previousAts: number | null;
  skillsScore: number | null;
  tasksTotal: number;
  tasksDone: number;
  jobsSaved: number;
  jobsApplied: number;
  bestMatch: number | null;
  interviewsDone: number;
  interviewScore: number | null;
};

export type StageStatus = { id: StageId; state: "done" | "current" | "open"; progress: number; note: string };

export type ReadinessSnapshot = {
  readiness: number;
  parts: Record<StageId, number | null>;
};

export type CycleView = {
  stages: StageStatus[];
  current: StageId | null;
  complete: boolean;
  readiness: number;
  parts: Record<StageId, number | null>;
  next: { title: string; detail: string; href: string; action: string };
};

export const TASKS_PER_CYCLE = 3;

export function viewCycle(f: CycleFacts): CycleView {
  const doneBy: Record<StageId, boolean> = {
    resume: f.atsScore !== null,
    skills: f.skillsScore !== null,
    plan: f.tasksDone >= TASKS_PER_CYCLE,
    jobs: f.jobsApplied > 0,
    interview: f.interviewsDone > 0,
  };
  const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const note: Record<StageId, string> = {
    resume: f.atsScore === null ? "Add your resume" : `Scored ${f.atsScore} out of 100`,
    skills: f.skillsScore === null ? "Compare yourself with a role" : `${f.skillsScore}% fit for ${f.targetRole ?? "your role"}`,
    plan: doneBy.plan ? `${plural(f.tasksDone, "task")} finished` : f.tasksTotal ? `${f.tasksDone} of ${TASKS_PER_CYCLE} tasks finished` : `Finish ${TASKS_PER_CYCLE} tasks`,
    jobs: f.jobsApplied ? `Applied to ${plural(f.jobsApplied, "job")}` : f.jobsSaved ? `${plural(f.jobsSaved, "job")} saved, none applied to` : "Apply to one job",
    interview: f.interviewScore !== null ? `Scored ${f.interviewScore} out of 100` : "Do one practice interview",
  };
  const progress: Record<StageId, number> = {
    resume: doneBy.resume ? 1 : 0,
    skills: doneBy.skills ? 1 : 0,
    plan: Math.min(1, f.tasksDone / TASKS_PER_CYCLE),
    jobs: doneBy.jobs ? 1 : f.jobsSaved ? 0.5 : 0,
    interview: doneBy.interview ? 1 : 0,
  };
  const current = STAGES.find((s) => !doneBy[s]) ?? null;
  const stages = STAGES.map((id) => ({
    id,
    state: doneBy[id] ? ("done" as const) : id === current ? ("current" as const) : ("open" as const),
    progress: progress[id],
    note: note[id],
  }));

  const parts: Record<StageId, number | null> = {
    resume: f.atsScore,
    skills: f.skillsScore,
    plan: f.tasksTotal ? Math.round(100 * Math.min(1, f.tasksDone / Math.max(TASKS_PER_CYCLE, Math.min(f.tasksTotal, 8)))) : null,
    jobs: f.bestMatch,
    interview: f.interviewScore,
  };
  const weights: Record<StageId, number> = { resume: 25, skills: 30, plan: 10, jobs: 10, interview: 25 };
  // Parts not measured yet count as zero, so readiness rises as evidence arrives and never flatters.
  const readiness = Math.round(STAGES.reduce((n, s) => n + (parts[s] ?? 0) * weights[s], 0) / 100);

  return { stages, current, complete: current === null, readiness, parts, next: nextStep(f, current) };
}

function nextStep(f: CycleFacts, current: StageId | null): CycleView["next"] {
  switch (current) {
    case "resume":
      return f.previousAts === null
        ? { title: "Start with your resume", detail: "Upload it or paste it. You get a score out of 100 and a list of fixes in a few seconds.", href: "/dashboard/resume", action: "Add resume" }
        : { title: "Bring your resume up to date", detail: `Last cycle it scored ${f.previousAts}. Add what you've learned and done since, then see if the number moved.`, href: "/dashboard/resume", action: "Add new version" };
    case "skills":
      return { title: f.targetRole ? `See how you compare with a ${f.targetRole}` : "Choose the role you want", detail: "Every skill the role needs, marked as proven, only listed, or missing.", href: "/dashboard/skills", action: "Check my skills" };
    case "plan":
      return { title: `Finish ${TASKS_PER_CYCLE - f.tasksDone} more ${TASKS_PER_CYCLE - f.tasksDone === 1 ? "task" : "tasks"}`, detail: "Your resume fixes and skill gaps are already in the plan. Do the top ones first.", href: "/dashboard/plan", action: "Open plan" };
    case "jobs":
      return f.jobsSaved
        ? { title: "Apply to one of your saved jobs", detail: f.bestMatch ? `Your best match is ${f.bestMatch}%. Mark it as applied when it's sent.` : "Mark it as applied when it's sent.", href: "/dashboard/jobs?view=tracker", action: "Open tracker" }
        : { title: "Find a job worth applying to", detail: "Live listings, scored against your resume.", href: "/dashboard/jobs", action: "Browse jobs" };
    case "interview":
      return { title: "Practise the interview", detail: "Questions come from the job, your gaps and your own resume lines.", href: "/dashboard/interview", action: "Set up interview" };
    default:
      return { title: "You've finished this cycle", detail: "Close it to save your scores and start the next one from a stronger place.", href: "/dashboard", action: "Start next cycle" };
  }
}
