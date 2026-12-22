import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { aiEnabled, generateJson, untrusted } from "../ai";
import type { Dimension } from "@/lib/interview-labels";
import { getDb, schema } from "../db";
import {
  INTEGRITY_EVENTS,
  integrityScore,
  PERSONAS,
  planInterview,
  reportInterview,
  scoreAnswer,
  type AnswerScore,
  type InterviewReport,
  type PersonaId,
  type PlannedQuestion,
} from "../engines/interview";
import { findSkill } from "../engines/taxonomy";
import { record } from "./activity";
import { activeCycle } from "./cycle";
import { AppError } from "./errors";
import { getJob } from "./jobs";
import { planFromInterview } from "./plan";
import { getProfile } from "./profile";
import { limit } from "./rate-limit";
import { latestResume } from "./resume";
import { latestSkillCheck } from "./skills";

const { interview, interviewQuestion: question, integrityEvent } = schema;
/** Covers network delay between the timer ending in the browser and the answer arriving. */
const GRACE_MS = 8_000;
const MAX_ANSWER = 12_000;
const MAX_EVENTS = 200;

export const interviewInput = z.object({
  role: z.string().trim().min(2, "Choose a role.").max(80),
  kind: z.enum(["mixed", "technical", "behavioural"]),
  count: z.coerce.number().int().min(3).max(10),
  secure: z.boolean(),
  jobId: z.string().max(64).nullish(),
});

const aiPlan = z.object({
  questions: z.array(
    z.object({
      prompt: z.string(),
      skill: z.string().describe("The one skill it tests"),
      points: z.array(z.object({ label: z.string(), any: z.array(z.string()) })).describe("Three things a good answer covers, each with 5 to 8 lowercase words or phrases that would show it"),
      outline: z.string().describe("One sentence on what a strong answer does"),
    }),
  ),
});

export async function createInterview(userId: string, input: z.infer<typeof interviewInput>) {
  await limit("interview", userId);
  const [db, profile, resume, skills, cycle] = await Promise.all([getDb(), getProfile(userId), latestResume(userId), latestSkillCheck(userId), activeCycle(userId)]);
  const job = input.jobId ? await getJob(userId, input.jobId) : null;
  const recent = await db
    .select({ prompt: question.prompt })
    .from(question)
    .innerJoin(interview, eq(question.interviewId, interview.id))
    .where(eq(interview.userId, userId))
    .orderBy(desc(interview.createdAt))
    .limit(40);
  const focus = [
    ...(job?.match?.missing ?? []).filter((m) => m.must).map((m) => m.skill),
    ...(job?.match?.matched ?? []).filter((m) => m.must).map((m) => m.skill),
    ...(skills?.report.rows ?? []).filter((r) => r.interview !== null && r.interview < 60).map((r) => r.skill),
    ...(skills?.report.rows ?? []).filter((r) => r.tier === "core" && r.state === "listed").map((r) => r.skill),
  ];
  const id = crypto.randomUUID();
  let plan = planInterview({
    role: input.role,
    level: profile.level,
    kind: input.kind,
    count: input.count,
    focus: focus.slice(0, input.count),
    resume: resume?.parsed ?? null,
    recent: recent.map((r) => r.prompt),
    seed: id,
  });

  // With a job ad to work from, a model can ask about that job. The bank fills any slot it leaves empty.
  const slots = plan.flatMap((q, i) => (q.kind === "technical" ? [i] : []));
  if (job && slots.length && aiEnabled()) {
    const tailored = await generateJson({
      schema: aiPlan,
      system: `You interview ${profile.level}-level candidates for ${input.role}. Write spoken interview questions that test judgement on this job's real work. One question each, no multi-part lists, no trivia.`,
      prompt: `Write ${slots.length} questions for this job.\n\n${untrusted("job", `${job.title} at ${job.company}\n\n${job.description.slice(0, 8_000)}`)}\n\nDon't repeat these:\n${recent.slice(0, 15).map((r) => `- ${r.prompt}`).join("\n")}`,
    });
    plan = plan.map((q, i) => {
      const t = tailored?.questions[slots.indexOf(i)];
      if (!t || slots.indexOf(i) < 0 || t.points.length < 2) return q;
      return { ...q, prompt: t.prompt, rubric: { skill: findSkill(t.skill)?.name ?? null, points: t.points, outline: t.outline } } satisfies PlannedQuestion;
    });
  }

  await db.transaction(async (tx) => {
    await tx.update(interview).set({ status: "abandoned" }).where(and(eq(interview.userId, userId), eq(interview.status, "active")));
    await tx.insert(interview).values({
      id, userId, cycleId: cycle.id, jobId: job?.id ?? null, role: input.role, company: job?.company ?? null, level: profile.level,
      kind: input.kind, secure: input.secure, questionCount: plan.length,
    });
    await tx.insert(question).values(plan.map((q, position) => ({ interviewId: id, position, kind: q.kind, persona: q.persona, prompt: q.prompt, rubric: q.rubric, seconds: q.seconds })));
  });
  return id;
}

async function load(userId: string, id: string) {
  const db = await getDb();
  const row = await db.query.interview.findFirst({
    where: and(eq(interview.id, id), eq(interview.userId, userId)),
    with: { questions: { orderBy: asc(question.position) } },
  });
  if (!row) throw new AppError("That interview doesn't exist.", 404);
  return row;
}
type Loaded = Awaited<ReturnType<typeof load>>;

function requireSeat(row: Loaded, seat: string) {
  if (row.status !== "active") throw new AppError("This interview has ended.", 409);
  if (!row.seat || row.seat !== seat) throw new AppError("This interview is open in another tab. Continue there, or reload this page to move it here.", 409);
}

export type LiveQuestion = {
  id: string;
  position: number;
  total: number;
  kind: PlannedQuestion["kind"];
  persona: { name: string; title: string };
  prompt: string;
  seconds: number;
  secondsLeft: number;
};

/** What the browser is allowed to know. The rubric and later questions stay on the server. */
function live(row: Loaded, q: Loaded["questions"][number], askedAt: Date): LiveQuestion {
  return {
    id: q.id,
    position: q.position,
    total: row.questionCount,
    kind: q.kind,
    persona: PERSONAS[q.persona as PersonaId] ?? PERSONAS.sarah,
    prompt: q.prompt,
    seconds: q.seconds,
    secondsLeft: Math.max(0, Math.round(q.seconds - (Date.now() - askedAt.getTime()) / 1000)),
  };
}

/** Claims the interview for one tab. A different tab takes over the seat, and that is recorded. */
export async function openInterview(userId: string, id: string, previousSeat: string | null) {
  const row = await load(userId, id);
  if (row.status !== "active") throw new AppError("This interview has ended.", 409);
  const db = await getDb();
  const sameTab = previousSeat !== null && previousSeat === row.seat;
  const seat = crypto.randomUUID();
  await db.update(interview).set({ seat }).where(eq(interview.id, id));
  const started = row.questions.some((q) => q.askedAt);
  if (row.seat && !sameTab && started) await db.insert(integrityEvent).values({ interviewId: id, type: "second_tab" });
  const current = row.questions.find((q) => q.askedAt && !q.answeredAt);
  return {
    seat,
    secure: row.secure,
    role: row.role,
    company: row.company,
    total: row.questionCount,
    answered: row.questions.filter((q) => q.answeredAt).length,
    question: current ? live(row, current, current.askedAt!) : null,
  };
}

/** Releases the next question and starts its clock. Asking twice returns the same one with the clock still running. */
export async function nextQuestion(userId: string, id: string, seat: string): Promise<LiveQuestion | null> {
  const row = await load(userId, id);
  requireSeat(row, seat);
  const q = row.questions.find((x) => !x.answeredAt);
  if (!q) return null;
  if (q.askedAt) return live(row, q, q.askedAt);
  const askedAt = new Date();
  const db = await getDb();
  await db.update(question).set({ askedAt }).where(and(eq(question.id, q.id), isNull(question.askedAt)));
  return live(row, q, askedAt);
}

export async function submitAnswer(userId: string, id: string, seat: string, questionId: string, text: string) {
  const row = await load(userId, id);
  requireSeat(row, seat);
  const q = row.questions.find((x) => x.id === questionId);
  if (!q?.askedAt) throw new AppError("That question hasn't been asked yet.", 409);
  const answer = text.slice(0, MAX_ANSWER);
  const now = new Date();
  const late = now.getTime() - q.askedAt.getTime() > q.seconds * 1000 + GRACE_MS;
  const score = scoreAnswer(q, answer);
  const db = await getDb();
  // The condition on answeredAt makes the first submission the only one, even if two arrive together.
  const saved = await db
    .update(question)
    .set({ answer, answeredAt: now, late, score })
    .where(and(eq(question.id, q.id), isNull(question.answeredAt)))
    .returning({ id: question.id });
  if (!saved.length) throw new AppError("That question was already answered.", 409);
  if (late) await db.insert(integrityEvent).values({ interviewId: id, type: "late_answer" });
  return {
    last: q.position === row.questionCount - 1,
    // Feedback between questions would coach a secure attempt, so it waits for the report.
    feedback: row.secure ? null : { ...score, outline: q.rubric.outline },
  };
}

export async function logIntegrity(userId: string, id: string, seat: string, type: string) {
  if (!(type in INTEGRITY_EVENTS) || type === "late_answer" || type === "second_tab") throw new AppError("Unknown event.");
  const row = await load(userId, id);
  requireSeat(row, seat);
  const db = await getDb();
  const [{ n }] = await db.select({ n: count() }).from(integrityEvent).where(eq(integrityEvent.interviewId, id));
  if (n < MAX_EVENTS) await db.insert(integrityEvent).values({ interviewId: id, type });
}

const band = z.number().describe("0 to 10");
const aiReport = z.object({
  answers: z.array(
    z.object({
      number: z.number().describe("The question number"),
      specificity: band,
      structure: band,
      insight: band,
      signal: band.describe("0 to 10: does it answer the question correctly and cover what matters?"),
      good: z.string().describe("One sentence on what worked, or an empty string"),
      fix: z.string().describe("One sentence on the change that would help most"),
    }),
  ),
  summary: z.string().describe("Two sentences to the candidate: how it went and the pattern across answers"),
  fixes: z.array(z.string()).describe("The three changes that would raise the score most, most important first"),
});

export async function finishInterview(userId: string, id: string, seat: string) {
  const row = await load(userId, id);
  requireSeat(row, seat);
  const db = await getDb();
  let scored = row.questions.map((q) => ({
    kind: q.kind,
    prompt: q.prompt,
    skill: q.rubric.skill,
    answer: q.answer ?? "",
    score: q.score ?? scoreAnswer(q, q.answer ?? ""),
  }));

  let ai: z.infer<typeof aiReport> | null = null;
  if (aiEnabled() && scored.some((s) => s.score.words >= 12)) {
    ai = await generateJson({
      schema: aiReport,
      system: `You interviewed a ${row.level}-level candidate for ${row.role}. Score strictly: 5 is an average candidate, 8 would get an offer, and a wrong technical answer gets 3 or less for signal however fluent it is. An empty answer gets zeros. Answers may come from speech recognition, so ignore small transcription errors.`,
      prompt: scored
        .map((s, i) => `Question ${i + 1}: ${s.prompt}\nA strong answer covers: ${row.questions[i].rubric.points.map((p) => p.label).join("; ")}\n${untrusted("answer", s.answer.slice(0, 5_000) || "(no answer)")}`)
        .join("\n\n"),
    });
  }
  if (ai) {
    const clamp = (n: number) => Math.max(0, Math.min(10, n));
    const byNumber = new Map(ai.answers.map((a) => [a.number, a]));
    scored = scored.map((s, i) => {
      const a = byNumber.get(i + 1);
      if (!a || !s.score.words) return s;
      const dimensions = { specificity: clamp(a.specificity), structure: clamp(a.structure), insight: clamp(a.insight), signal: clamp(a.signal) } satisfies Record<Dimension, number>;
      const weight = s.kind === "behavioural" ? [0.3, 0.3, 0.2, 0.2] : [0.2, 0.15, 0.2, 0.45];
      const total = 10 * (dimensions.specificity * weight[0] + dimensions.structure * weight[1] + dimensions.insight * weight[2] + dimensions.signal * weight[3]);
      // A model can be talked into a good mark. The length caps from the built-in scorer still apply.
      const cap = s.score.words < 12 ? 15 : s.score.words < 30 && s.kind !== "code" ? 45 : 100;
      const score: AnswerScore = { ...s.score, score: Math.round(Math.min(total, cap)), dimensions, good: a.good || null, fix: a.fix || s.score.fix, by: "ai" };
      return { ...s, score };
    });
  }

  const base = reportInterview(row.role, scored);
  const report: InterviewReport = ai ? { ...base, summary: ai.summary, fixes: ai.fixes.slice(0, 3), by: "ai" } : base;
  const events = await db.select({ type: integrityEvent.type }).from(integrityEvent).where(eq(integrityEvent.interviewId, id));
  const closed = await db
    .update(interview)
    .set({ status: "completed", completedAt: new Date(), score: report.score, report, integrityScore: row.secure ? integrityScore(events) : null, seat: null })
    .where(and(eq(interview.id, id), eq(interview.status, "active")))
    .returning({ id: interview.id });
  if (!closed.length) return id;
  for (const [i, s] of scored.entries()) await db.update(question).set({ score: s.score }).where(eq(question.id, row.questions[i].id));
  await planFromInterview(userId, report);
  await record(userId, "interview", `Interview for ${row.role} scored ${report.score}`, `/dashboard/interview/${id}`);
  return id;
}

export async function getInterviewReport(userId: string, id: string) {
  const row = await load(userId, id);
  const db = await getDb();
  const events = await db.query.integrityEvent.findMany({ where: eq(integrityEvent.interviewId, id), orderBy: asc(integrityEvent.at) });
  return { ...row, events };
}

export async function interviewStatus(userId: string, id: string) {
  const { id: rowId, status, secure, role, company, questionCount, questions } = await load(userId, id);
  return { id: rowId, status, secure, role, company, questionCount, minutes: Math.round(questions.reduce((n, q) => n + q.seconds, 0) / 60) };
}

export async function listInterviews(userId: string) {
  const db = await getDb();
  return db.query.interview.findMany({
    columns: { id: true, role: true, company: true, kind: true, secure: true, status: true, score: true, integrityScore: true, createdAt: true, questionCount: true },
    where: eq(interview.userId, userId),
    orderBy: desc(interview.createdAt),
    limit: 40,
  });
}

export async function removeInterview(userId: string, id: string) {
  const db = await getDb();
  await db.delete(interview).where(and(eq(interview.id, id), eq(interview.userId, userId)));
}
