import { and, eq } from "drizzle-orm";
import { getDb, schema } from "../db";

/** Everything stored about a person, without credentials or session tokens. */
export async function exportAccount(userId: string) {
  const db = await getDb();
  const s = schema;
  const [user, profile, cycles, resumes, skillAnalyses, userSkills, tasks, jobs, interviews, messages, portfolio, review, activity] = await Promise.all([
    db.query.user.findFirst({ where: eq(s.user.id, userId), columns: { name: true, email: true, createdAt: true } }),
    db.query.profile.findFirst({ where: eq(s.profile.userId, userId) }),
    db.query.cycle.findMany({ where: eq(s.cycle.userId, userId) }),
    db.query.resume.findMany({ where: eq(s.resume.userId, userId) }),
    db.query.skillAnalysis.findMany({ where: eq(s.skillAnalysis.userId, userId) }),
    db.query.userSkill.findMany({ where: eq(s.userSkill.userId, userId) }),
    db.query.planTask.findMany({ where: eq(s.planTask.userId, userId) }),
    db.query.job.findMany({ where: eq(s.job.userId, userId) }),
    db.query.interview.findMany({ where: eq(s.interview.userId, userId), columns: { seat: false }, with: { questions: true, events: true } }),
    db.query.coachMessage.findMany({ where: eq(s.coachMessage.userId, userId) }),
    db.query.portfolio.findFirst({ where: eq(s.portfolio.userId, userId) }),
    db.query.review.findFirst({ where: eq(s.review.userId, userId) }),
    db.query.activity.findMany({ where: eq(s.activity.userId, userId) }),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    user, profile, cycles, resumes, skillAnalyses, userSkills, tasks, jobs,
    // An unfinished interview's questions and marking notes stay hidden here too.
    interviews: interviews.map((i) => (i.status === "active" ? { ...i, questions: [] } : i)),
    messages, portfolio, review: review ?? null, activity,
  };
}

/** False for people who only ever signed in through Google or GitHub. */
export async function hasPassword(userId: string) {
  const db = await getDb();
  const row = await db.query.account.findFirst({ columns: { id: true }, where: and(eq(schema.account.userId, userId), eq(schema.account.providerId, "credential")) });
  return Boolean(row);
}
