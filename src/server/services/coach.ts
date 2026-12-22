import { and, desc, eq } from "drizzle-orm";
import { aiEnabled, streamText, untrusted, type ChatTurn } from "../ai";
import { brand } from "@/lib/brand";
import { getDb, schema } from "../db";
import type { TabId } from "@/lib/coach-starters";
import { ruleCoach, type CoachContext } from "../engines/coach";
import { currentCycle } from "./cycle";
import { listInterviews } from "./interview";
import { listJobs } from "./jobs";
import { listTasks } from "./plan";
import { getProfile } from "./profile";
import { limit } from "./rate-limit";
import { latestResume } from "./resume";
import { latestSkillCheck } from "./skills";

const t = schema.coachMessage;

export async function coachHistory(userId: string, take = 40) {
  const db = await getDb();
  const rows = await db.query.coachMessage.findMany({ where: eq(t.userId, userId), orderBy: desc(t.createdAt), limit: take });
  return rows.reverse();
}

export async function clearCoach(userId: string) {
  const db = await getDb();
  await db.delete(t).where(eq(t.userId, userId));
}

async function lastReport(userId: string) {
  const db = await getDb();
  const row = await db.query.interview.findFirst({
    columns: { report: true },
    where: and(eq(schema.interview.userId, userId), eq(schema.interview.status, "completed")),
    orderBy: desc(schema.interview.completedAt),
  });
  return row?.report ?? null;
}

export async function coachContext(userId: string, name: string): Promise<CoachContext & { resumeText: string | null; interviews: number }> {
  const [profile, cycle, resume, skills, tasks, jobs, interview, interviews] = await Promise.all([
    getProfile(userId), currentCycle(userId), latestResume(userId), latestSkillCheck(userId), listTasks(userId), listJobs(userId), lastReport(userId), listInterviews(userId),
  ]);
  return {
    name,
    targetRole: profile.targetRole,
    level: profile.level,
    hoursPerWeek: profile.hoursPerWeek,
    cycleNumber: cycle.number,
    cycle: cycle.view,
    ats: resume?.ats ?? null,
    skills: skills?.report ?? null,
    tasks: tasks.map(({ title, detail, hours, status }) => ({ title, detail, hours, status })),
    jobs: jobs.map(({ title, company, status, matchScore }) => ({ title, company, status, matchScore })),
    interview,
    resumeText: resume?.rawText ?? null,
    interviews: interviews.length,
  };
}

function brief(c: Awaited<ReturnType<typeof coachContext>>) {
  return JSON.stringify({
    targetRole: c.targetRole,
    level: c.level,
    hoursPerWeek: c.hoursPerWeek,
    cycle: { number: c.cycleNumber, readiness: c.cycle.readiness, parts: c.cycle.parts, next: c.cycle.next.title },
    resume: c.ats && { score: c.ats.score, issues: c.ats.issues.slice(0, 6).map((i) => ({ title: i.title, evidence: i.evidence, fix: i.fix })), missingKeywords: c.ats.keywords.missing.slice(0, 10) },
    skills: c.skills && { role: c.skills.role, fit: c.skills.score, learnNext: c.skills.path.slice(0, 5).map((p) => ({ skill: p.skill, hours: p.hours, why: p.why })) },
    plan: c.tasks.filter((x) => x.status !== "done").slice(0, 8).map((x) => x.title),
    jobs: c.jobs.slice(0, 8),
    lastInterview: c.interview && { score: c.interview.score, dimensions: c.interview.dimensions, fixes: c.interview.fixes },
  });
}

/** Yields the reply as it's produced and stores both sides of the exchange. */
export async function* coachReply(user: { id: string; name: string }, question: string, tab: TabId): AsyncGenerator<string> {
  await limit("coach", user.id);
  const db = await getDb();
  const [context, history] = await Promise.all([coachContext(user.id, user.name), coachHistory(user.id, 12)]);
  await db.insert(t).values({ userId: user.id, role: "user", content: question, tab });

  let reply = "";
  let spoke = false;
  if (aiEnabled()) {
    try {
      const turns: ChatTurn[] = [];
      for (const m of history) {
        const role = m.role === "user" ? "user" : "assistant";
        // Providers expect the two sides to alternate, starting with the user.
        if (turns.at(-1)?.role === role) turns[turns.length - 1].content += `\n\n${m.content}`;
        else if (turns.length || role === "user") turns.push({ role, content: m.content });
      }
      if (turns.at(-1)?.role === "user") turns.pop();
      turns.push({ role: "user", content: `(I'm on the ${tab} tab.)\n${question}` });
      const system = `You are the career coach inside ${brand.name}. You're talking to ${user.name.split(" ")[0]}.
Answer from their own results below. Be specific: name their lines, scores and jobs. If something isn't in the data, say so.
Keep it under 150 words unless they ask for a draft. Plain words, short paragraphs, "- " for lists, **bold** sparingly. End with one next action.
Don't quote salary figures. Don't promise outcomes. If they sound distressed about more than work, suggest they talk to someone they trust or a local helpline.

${untrusted("results", brief(context))}
${context.resumeText ? untrusted("resume", context.resumeText.slice(0, 12_000)) : "They haven't added a resume yet."}`;
      for await (const piece of streamText({ system, turns })) {
        spoke = true;
        reply += piece;
        yield piece;
      }
    } catch (err) {
      console.warn("[coach]", err instanceof Error ? err.message : err);
      if (spoke) {
        const note = "\n\n(The connection to the AI model dropped here. Ask again to continue.)";
        reply += note;
        yield note;
      }
    }
  }
  if (!spoke) {
    reply = ruleCoach(question, context);
    yield reply;
  }
  await db.insert(t).values({ userId: user.id, role: "coach", content: reply, tab });
}
