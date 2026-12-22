import { and, count, desc, eq, gte, isNotNull, max, ne } from "drizzle-orm";
import { getDb, schema } from "../db";
import { viewCycle, type CycleFacts } from "../engines/cycle";
import { record } from "./activity";
import { AppError } from "./errors";
import { getProfile } from "./profile";

const { cycle, resume, skillAnalysis, planTask, job, interview } = schema;

export async function activeCycle(userId: string) {
  const db = await getDb();
  const open = and(eq(cycle.userId, userId), eq(cycle.status, "active"));
  const found = await db.query.cycle.findFirst({ where: open });
  if (found) return found;
  const [last] = await db.select({ n: max(cycle.number) }).from(cycle).where(eq(cycle.userId, userId));
  // Two requests can arrive together on a first visit. The unique index lets only one insert through.
  await db.insert(cycle).values({ userId, number: (last?.n ?? 0) + 1 }).onConflictDoNothing();
  return (await db.query.cycle.findFirst({ where: open }))!;
}

export async function cycleFacts(userId: string): Promise<CycleFacts & { number: number; startedAt: Date; cycleId: string }> {
  const db = await getDb();
  const [active, profile] = await Promise.all([activeCycle(userId), getProfile(userId)]);
  const mine = <T extends { userId: typeof resume.userId | typeof job.userId }>(t: T) => eq(t.userId, userId);
  const [latest, previous, skills, tasks, done, saved, applied, best, interviews] = await Promise.all([
    db.select({ s: resume.atsScore }).from(resume).where(and(mine(resume), eq(resume.cycleId, active.id))).orderBy(desc(resume.version)).limit(1),
    db.select({ s: resume.atsScore }).from(resume).where(and(mine(resume), ne(resume.cycleId, active.id))).orderBy(desc(resume.version)).limit(1),
    db.select({ s: skillAnalysis.score }).from(skillAnalysis).where(and(eq(skillAnalysis.userId, userId), eq(skillAnalysis.cycleId, active.id))).orderBy(desc(skillAnalysis.createdAt)).limit(1),
    db.select({ n: count() }).from(planTask).where(and(eq(planTask.userId, userId), ne(planTask.status, "done"))),
    db.select({ n: count() }).from(planTask).where(and(eq(planTask.userId, userId), eq(planTask.status, "done"), gte(planTask.completedAt, active.startedAt))),
    db.select({ n: count() }).from(job).where(and(mine(job), eq(job.status, "saved"))),
    db.select({ n: count() }).from(job).where(and(mine(job), isNotNull(job.appliedAt), gte(job.appliedAt, active.startedAt))),
    db.select({ s: max(job.matchScore) }).from(job).where(and(mine(job), ne(job.status, "closed"))),
    db.select({ s: interview.score }).from(interview).where(and(eq(interview.userId, userId), eq(interview.cycleId, active.id), eq(interview.status, "completed"))).orderBy(desc(interview.completedAt)),
  ]);
  return {
    cycleId: active.id,
    number: active.number,
    startedAt: active.startedAt,
    targetRole: profile.targetRole,
    atsScore: latest[0]?.s ?? null,
    previousAts: previous[0]?.s ?? null,
    skillsScore: skills[0]?.s ?? null,
    tasksTotal: tasks[0].n + done[0].n,
    tasksDone: done[0].n,
    jobsSaved: saved[0].n,
    jobsApplied: applied[0].n,
    bestMatch: best[0]?.s ?? null,
    interviewsDone: interviews.length,
    interviewScore: interviews[0]?.s ?? null,
  };
}

export async function currentCycle(userId: string) {
  const facts = await cycleFacts(userId);
  return { number: facts.number, startedAt: facts.startedAt, facts, view: viewCycle(facts) };
}

export async function cycleHistory(userId: string) {
  const db = await getDb();
  return db.query.cycle.findMany({
    where: and(eq(cycle.userId, userId), eq(cycle.status, "completed")),
    orderBy: desc(cycle.number),
  });
}

/** Closes a finished cycle, keeps its scores, and opens the next one. */
export async function completeCycle(userId: string) {
  const { view, facts } = await currentCycle(userId);
  if (!view.complete) throw new AppError("Finish all five stages before closing the cycle.");
  const db = await getDb();
  await db.transaction(async (tx) => {
    const closed = await tx
      .update(cycle)
      .set({ status: "completed", completedAt: new Date(), snapshot: { readiness: view.readiness, parts: view.parts } })
      .where(and(eq(cycle.id, facts.cycleId), eq(cycle.status, "active")))
      .returning({ id: cycle.id });
    if (!closed.length) throw new AppError("This cycle was already closed.", 409);
    await tx.insert(cycle).values({ userId, number: facts.number + 1 });
  });
  await record(userId, "cycle", `Finished cycle ${facts.number} at ${view.readiness} readiness`, "/dashboard");
  return facts.number + 1;
}
