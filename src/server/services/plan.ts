import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../db";
import type { AtsReport } from "../engines/ats";
import type { InterviewReport } from "../engines/interview";
import type { SkillsReport } from "../engines/skills-gap";
import { slugify } from "../engines/text";
import { AppError } from "./errors";
import { activeCycle } from "./cycle";

const t = schema.planTask;
export type PlanTask = typeof t.$inferSelect;
type NewTask = Pick<PlanTask, "dedupeKey" | "title" | "detail" | "hours" | "priority"> & Partial<Pick<PlanTask, "skill" | "link">>;

type Outcome = "done" | "drop" | "keep";

/**
 * Brings the plan in line with a fresh analysis. New findings become tasks. For open tasks the
 * analysis no longer mentions, `settle` decides: done only when there's evidence it was fixed,
 * dropped when it stopped being relevant (a new target role), kept otherwise.
 */
async function sync(
  userId: string,
  source: PlanTask["source"],
  tasks: NewTask[],
  opts: { settle: (task: PlanTask) => Outcome; reopen: "always" | "from-earlier-cycles" },
) {
  const db = await getDb();
  const { id: cycleId, startedAt } = await activeCycle(userId);
  const reopen =
    opts.reopen === "always" ? sql`${t.status} = 'done'` : sql`${t.status} = 'done' and ${t.completedAt} < ${startedAt.toISOString()}`;
  if (tasks.length)
    await db
      .insert(t)
      .values(tasks.map((x) => ({ ...x, userId, cycleId, source })))
      .onConflictDoUpdate({
        target: [t.userId, t.dedupeKey],
        set: {
          title: sql`excluded.title`,
          detail: sql`excluded.detail`,
          hours: sql`excluded.hours`,
          priority: sql`excluded.priority`,
          link: sql`excluded.link`,
          status: sql`case when ${reopen} then 'todo' else ${t.status} end`,
          completedAt: sql`case when ${reopen} then null else ${t.completedAt} end`,
        },
      });
  const current = new Set(tasks.map((x) => x.dedupeKey));
  const open = await db.query.planTask.findMany({
    where: and(eq(t.userId, userId), eq(t.source, source), inArray(t.status, ["todo", "doing"])),
  });
  const settled = open.filter((x) => !current.has(x.dedupeKey)).map((x) => [x.id, opts.settle(x)] as const);
  const ids = (o: Outcome) => settled.filter(([, v]) => v === o).map(([id]) => id);
  if (ids("done").length) await db.update(t).set({ status: "done", completedAt: new Date() }).where(inArray(t.id, ids("done")));
  if (ids("drop").length) await db.delete(t).where(inArray(t.id, ids("drop")));
}

export async function planFromResume(userId: string, ats: AtsReport) {
  const weight = { critical: 95, high: 80, medium: 60 };
  const byCheck = new Map<string, NewTask>();
  for (const i of ats.issues) {
    // Missing skills are handled by the skills stage, which knows how long each takes to learn.
    if (i.check === "keywords") continue;
    const key = `resume:${i.check}:${slugify(i.title.replace(/\d+/g, ""))}`;
    byCheck.set(key, {
      dedupeKey: key,
      title: i.title,
      detail: i.fix,
      hours: i.check === "results" ? 2 : 0.5,
      priority: weight[i.severity],
      link: "/dashboard/resume",
    });
  }
  await sync(userId, "resume", [...byCheck.values()], {
    // Every check runs on every version, so a finding that's gone was fixed.
    settle: () => "done",
    reopen: "always",
  });
}

export async function planFromSkills(userId: string, report: SkillsReport) {
  await sync(
    userId,
    "skills",
    report.path.map((p, i) => ({
      dedupeKey: `skill:${slugify(p.skill)}`,
      title: report.rows.find((r) => r.skill === p.skill)?.state === "listed" ? `Show ${p.skill} in use` : `Learn and use ${p.skill}`,
      detail: `${p.why} ${p.project}`,
      hours: p.hours,
      priority: 75 - i * 4,
      skill: p.skill,
      link: p.link,
    })),
    {
      settle: (task) => {
        const row = report.rows.find((r) => r.skill === task.skill);
        return row?.state === "proven" ? "done" : row ? "keep" : "drop";
      },
      reopen: "from-earlier-cycles",
    },
  );
}

export async function planFromInterview(userId: string, report: InterviewReport) {
  const weak = Object.entries(report.skills).filter(([, s]) => s < 60).slice(0, 2);
  await sync(
    userId,
    "interview",
    [
      ...report.fixes.slice(0, 1).map((fix) => ({
        dedupeKey: "interview:fix",
        title: "Redo your weakest interview answer",
        detail: `${fix}${report.weakest ? ` The question was: "${report.weakest.question}"` : ""}`,
        hours: 0.5,
        priority: 78,
        link: "/dashboard/interview",
      })),
      ...weak.map(([skill, score]) => ({
        dedupeKey: `interview:${slugify(skill)}`,
        title: `Prepare a better answer about ${skill}`,
        detail: `You scored ${score} on it. Write down one real example, what you chose and why, and how you knew it worked.`,
        hours: 1,
        priority: 72,
        skill,
        link: "/dashboard/interview",
      })),
    ],
    {
      settle: (task) => (task.skill && (report.skills[task.skill] ?? 0) >= 60 ? "done" : task.skill ? "keep" : "done"),
      reopen: "always",
    },
  );
}

export async function listTasks(userId: string) {
  const db = await getDb();
  return db.query.planTask.findMany({
    where: eq(t.userId, userId),
    orderBy: [desc(t.priority), asc(t.createdAt)],
    limit: 200,
  });
}

export const taskInput = z.object({
  title: z.string().trim().min(2, "Give the task a name.").max(140),
  detail: z.string().trim().max(1000).default(""),
  hours: z.coerce.number().min(0.25).max(200).default(1),
});

export async function addTask(userId: string, input: z.infer<typeof taskInput>) {
  const db = await getDb();
  const { id: cycleId } = await activeCycle(userId);
  await db.insert(t).values({ ...input, userId, cycleId, source: "own", dedupeKey: `own:${crypto.randomUUID()}`, priority: 70 });
}

export async function setTaskStatus(userId: string, id: string, status: PlanTask["status"]) {
  const db = await getDb();
  const rows = await db
    .update(t)
    .set({ status, completedAt: status === "done" ? new Date() : null })
    .where(and(eq(t.id, id), eq(t.userId, userId)))
    .returning({ id: t.id });
  if (!rows.length) throw new AppError("That task no longer exists.", 404);
}

export async function removeTask(userId: string, id: string) {
  const db = await getDb();
  await db.delete(t).where(and(eq(t.id, id), eq(t.userId, userId)));
}
