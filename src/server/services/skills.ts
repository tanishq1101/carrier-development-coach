import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "../db";
import { analyseSkills } from "../engines/skills-gap";
import { findRole, findSkill } from "../engines/taxonomy";
import { record } from "./activity";
import { activeCycle } from "./cycle";
import { AppError } from "./errors";
import { readMarket } from "./listings";
import { planFromSkills } from "./plan";
import { getProfile, updateProfile } from "./profile";
import { latestResume } from "./resume";

const { skillAnalysis, userSkill, interview } = schema;

export async function confirmedSkills(userId: string) {
  const db = await getDb();
  const rows = await db.select({ skill: userSkill.skill }).from(userSkill).where(eq(userSkill.userId, userId)).orderBy(userSkill.createdAt);
  return rows.map((r) => r.skill);
}

export async function setSkill(userId: string, name: string, on: boolean) {
  const skill = findSkill(name);
  if (!skill) throw new AppError(`"${name}" isn't in the skill list yet. Try a more common spelling.`);
  const db = await getDb();
  if (on) await db.insert(userSkill).values({ userId, skill: skill.name }).onConflictDoNothing();
  else await db.delete(userSkill).where(and(eq(userSkill.userId, userId), eq(userSkill.skill, skill.name)));
  return skill.name;
}

/** Average score per skill over the last five completed interviews. */
export async function interviewEvidence(userId: string) {
  const db = await getDb();
  const rows = await db.query.interview.findMany({
    columns: { report: true },
    where: and(eq(interview.userId, userId), eq(interview.status, "completed")),
    orderBy: desc(interview.completedAt),
    limit: 5,
  });
  const all: Record<string, number[]> = {};
  for (const r of rows) for (const [skill, score] of Object.entries(r.report?.skills ?? {})) (all[skill] ??= []).push(score);
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b, 0) / v.length)]));
}

export async function runSkillCheck(userId: string, roleInput?: string) {
  const profile = await getProfile(userId);
  const wanted = roleInput?.trim() || profile.targetRole;
  if (!wanted) throw new AppError("Choose a target role first.");
  const role = findRole(wanted);
  if (!role) throw new AppError(`There's no skill map for "${wanted}" yet. Pick the closest role from the list.`);
  if (profile.targetRole !== role.name) await updateProfile(userId, { targetRole: role.name });

  const [resume, confirmed, evidence, market, cycle] = await Promise.all([
    latestResume(userId),
    confirmedSkills(userId),
    interviewEvidence(userId),
    readMarket(role.name),
    activeCycle(userId),
  ]);
  if (!resume && !confirmed.length) throw new AppError("Add your resume first, or tick a few skills you already have.");
  const report = analyseSkills({ role: role.name, resume: resume?.parsed ?? null, confirmed, interview: evidence, market, hoursPerWeek: profile.hoursPerWeek })!;
  const db = await getDb();
  const [row] = await db
    .insert(skillAnalysis)
    .values({ userId, cycleId: cycle.id, resumeId: resume?.id ?? null, role: role.name, score: report.score, report })
    .returning();
  await planFromSkills(userId, report);
  await record(userId, "skills", `${report.score}% fit for ${role.name}`, "/dashboard/skills");
  return row;
}

export async function latestSkillCheck(userId: string) {
  const db = await getDb();
  return db.query.skillAnalysis.findFirst({ where: eq(skillAnalysis.userId, userId), orderBy: desc(skillAnalysis.createdAt) });
}

export async function skillHistory(userId: string) {
  const db = await getDb();
  return db
    .select({ role: skillAnalysis.role, score: skillAnalysis.score, createdAt: skillAnalysis.createdAt })
    .from(skillAnalysis)
    .where(eq(skillAnalysis.userId, userId))
    .orderBy(desc(skillAnalysis.createdAt))
    .limit(12);
}
