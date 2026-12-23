import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { generateJson, untrusted } from "../ai";
import { getDb, schema } from "../db";
import { auditResume } from "../engines/ats";
import { parseResume, PARSER_VERSION, type Layout } from "../engines/resume-parser";
import { record } from "./activity";
import { activeCycle } from "./cycle";
import { AppError } from "./errors";
import { planFromResume } from "./plan";
import { getProfile } from "./profile";
import { limit } from "./rate-limit";

const t = schema.resume;
export type Resume = typeof t.$inferSelect;

const aiNotes = z.object({
  verdict: z.string().describe("Two sentences to the candidate: what a hiring manager would think after ten seconds, and the biggest thing to change."),
  summary: z.string().describe("A two-line professional summary for the top of the resume, using only facts in it."),
  rewrites: z
    .array(z.object({ before: z.string(), after: z.string(), why: z.string() }))
    .describe("Up to five of the weakest bullets, rewritten as action, method, result. Where a number is missing write [number] and never make one up."),
  missing: z.array(z.string()).describe("Up to four things a hiring manager for this role would look for and not find."),
});
export type ResumeAiNotes = z.infer<typeof aiNotes>;

export async function latestResume(userId: string) {
  const db = await getDb();
  const row = await db.query.resume.findFirst({ where: eq(t.userId, userId), orderBy: desc(t.version) });
  if (!row || row.parsed.parser === PARSER_VERSION) return row;
  // Read by an older version of the parser. Every score built on it would repeat its mistakes.
  const profile = await getProfile(userId);
  const parsed = parseResume(row.rawText, row.parsed.layout, new Date());
  const ats = auditResume(parsed, row.rawText, profile.targetRole);
  const [fresh] = await db.update(t).set({ parsed, ats, atsScore: ats.score }).where(eq(t.id, row.id)).returning();
  return fresh ?? row;
}

export async function getResume(userId: string, id: string) {
  const db = await getDb();
  const row = await db.query.resume.findFirst({ where: and(eq(t.id, id), eq(t.userId, userId)) });
  if (!row) throw new AppError("That resume no longer exists.", 404);
  return row;
}

export async function resumeVersions(userId: string) {
  const db = await getDb();
  return db
    .select({ id: t.id, version: t.version, fileName: t.fileName, atsScore: t.atsScore, createdAt: t.createdAt, cycleId: t.cycleId })
    .from(t)
    .where(eq(t.userId, userId))
    .orderBy(desc(t.version));
}

export async function addResume(userId: string, input: { fileName: string; text: string; layout: Layout }) {
  await limit("resume", userId);
  if (!input.layout.scanned && input.text.trim().split(/\s+/).length < 25)
    throw new AppError("There's too little text there to check. Paste the whole resume.");
  const [db, profile, cycle] = await Promise.all([getDb(), getProfile(userId), activeCycle(userId)]);
  const parsed = parseResume(input.text, input.layout, new Date());
  const ats = auditResume(parsed, input.text, profile.targetRole);
  const previous = await latestResume(userId);

  const insert = (version: number) =>
    db
      .insert(t)
      .values({ userId, cycleId: cycle.id, version, fileName: input.fileName.slice(0, 160), rawText: input.text, parsed, ats, atsScore: ats.score })
      .onConflictDoNothing()
      .returning();
  let version = (previous?.version ?? 0) + 1;
  let [row] = await insert(version);
  // Two uploads at the same moment: the unique index refuses one, which then takes the next number.
  while (!row && version < (previous?.version ?? 0) + 5) [row] = await insert(++version);
  if (!row) throw new AppError("Another upload is still being saved. Try again.", 409);

  await planFromResume(userId, ats);
  const change = previous ? ats.score - previous.atsScore : 0;
  await record(userId, "resume", `Resume version ${row.version} scored ${ats.score}${change ? ` (${change > 0 ? "+" : "−"}${Math.abs(change)})` : ""}`, "/dashboard/resume");
  return row;
}

/** Runs the current text again, for a new cycle or a new target role. */
export async function recheckResume(userId: string) {
  const last = await latestResume(userId);
  if (!last) throw new AppError("Add a resume first.");
  return addResume(userId, { fileName: last.fileName, text: last.rawText, layout: last.parsed.layout });
}

export async function deleteResume(userId: string, id: string) {
  const db = await getDb();
  await db.delete(t).where(and(eq(t.id, id), eq(t.userId, userId)));
}

export async function reviewWithAi(userId: string, id: string): Promise<ResumeAiNotes> {
  const row = await getResume(userId, id);
  if (row.aiNotes) return row.aiNotes;
  await limit("ai", userId);
  const profile = await getProfile(userId);
  const notes = await generateJson({
    schema: aiNotes,
    system: `You are a hiring manager for ${profile.targetRole ?? "the role this resume suits best"} who reads two hundred resumes a week. Be direct, specific and kind. Quote the candidate's own lines. Plain words, no flattery.`,
    prompt: `${untrusted("resume", row.rawText.slice(0, 24_000))}\n\nWeakest bullets found by our checker:\n${row.ats.bullets
      .slice(0, 6)
      .map((b) => `- ${b.text}`)
      .join("\n")}`,
  });
  if (!notes) throw new AppError("The AI model didn't answer. Your built-in results are unaffected. Try again in a minute.", 502);
  const db = await getDb();
  await db.update(t).set({ aiNotes: notes }).where(eq(t.id, id));
  return notes;
}
