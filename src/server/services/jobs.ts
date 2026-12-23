import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { generateJson, untrusted } from "../ai";
import { getDb, schema } from "../db";
import type { JobStatus } from "../db/schema";
import { findBias } from "../engines/bias";
import { jobLevel, matchJob, readJob, type Level } from "../engines/jd-match";
import { isGig, levelGap, rank } from "../engines/job-rank";
import { roleTitle } from "../engines/text";
import { record } from "./activity";
import { activeCycle } from "./cycle";
import { AppError } from "./errors";
import { getListing, searchListings } from "./listings";
import { getProfile } from "./profile";
import { limit } from "./rate-limit";
import { latestResume } from "./resume";
import { confirmedSkills } from "./skills";

const t = schema.job;
export type Job = typeof t.$inferSelect;
export const JOB_STATUSES: JobStatus[] = ["saved", "applied", "interviewing", "offer", "closed"];

export type ScoredListing = {
  id: string;
  source: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  salary: string | null;
  postedAt: Date | null;
  description: string;
  score: number | null;
  verdict: string | null;
  level: Level | null;
  /** Task work for training AI models, not a post at the company. */
  gig: boolean;
  /** The job asked for, rather than a neighbouring one. */
  exact: boolean;
  /** Named skills the person has, out of those the ad names. */
  skills: { have: number; of: number };
  experience: string | null;
  matched: string[];
  missing: string[];
  saved: boolean;
};

export type JobSearch = {
  query?: string;
  country?: string | null;
  remoteOnly?: boolean;
  /** "mine" leaves out jobs two or more levels away from the person's own. */
  level?: "mine" | "any";
  sort?: "fit" | "newest";
};

export async function findJobs(userId: string, input: JobSearch) {
  await limit("jobs", userId);
  const [profile, resume, confirmed, saved] = await Promise.all([getProfile(userId), latestResume(userId), confirmedSkills(userId), listJobs(userId)]);
  const query = input.query?.trim() || profile.targetRole || "";
  if (!query) return { query, country: profile.country, listings: [], hidden: 0, sources: [], readAt: null };
  const country = input.country === undefined ? profile.country : input.country;
  const found = await searchListings({ query, country, remoteOnly: input.remoteOnly ?? profile.remoteOnly, entry: profile.level === "entry" });
  const savedKeys = new Set(saved.map((j) => j.listingKey));
  const now = Date.now();
  const all = found.listings.map((l) => {
    const m = resume ? matchJob(resume.parsed, l.needs, confirmed) : null;
    const level = l.needs.level ?? jobLevel(l.title, l.needs.years);
    const hard = l.needs.requirements.filter((r) => !r.soft).map((r) => r.skill);
    const own = new Set(m?.matched.map((x) => x.skill));
    const gig = isGig(l.title, l.description);
    const gap = levelGap(level, profile.level);
    const row: ScoredListing = {
      id: l.id, source: l.source, title: l.title, company: l.company, location: l.location, remote: l.remote, url: l.url, salary: l.salary,
      postedAt: l.postedAt, description: l.description.slice(0, 2400),
      score: m?.score ?? null, verdict: m?.verdict ?? null,
      level, gig, exact: l.titleFit >= 0.8,
      skills: { have: hard.filter((s) => own.has(s)).length, of: hard.length },
      experience: m && (l.needs.years || level) ? m.dimensions.find((d) => d.id === "experience")!.note : null,
      matched: m?.matched.filter((x) => hard.includes(x.skill)).map((x) => x.skill).slice(0, 8) ?? [],
      missing: m?.missing.filter((x) => x.must && hard.includes(x.skill)).map((x) => x.skill).slice(0, 6) ?? [],
      saved: savedKeys.has(l.id),
    };
    return { row, far: gap !== null && Math.abs(gap) >= 2, order: rank({ title: l.titleFit, score: row.score, gap, gig, postedAt: l.postedAt }, now) };
  });
  const near = input.level === "any" ? all : all.filter((x) => !x.far);
  near.sort((a, b) => (input.sort === "newest" ? (b.row.postedAt?.getTime() ?? 0) - (a.row.postedAt?.getTime() ?? 0) : Number(b.row.exact) - Number(a.row.exact)) || b.order - a.order);
  return { query, country, listings: near.slice(0, 60).map((x) => x.row), hidden: all.length - near.length, sources: found.sources, readAt: found.readAt };
}

export async function listJobs(userId: string) {
  const db = await getDb();
  return db.query.job.findMany({ where: eq(t.userId, userId), orderBy: desc(t.updatedAt), limit: 300 });
}

export async function getJob(userId: string, id: string) {
  const db = await getDb();
  const row = await db.query.job.findFirst({ where: and(eq(t.id, id), eq(t.userId, userId)) });
  if (!row) throw new AppError("That job isn't in your tracker.", 404);
  return row;
}

async function insertJob(userId: string, input: Pick<Job, "listingKey" | "source" | "title" | "company" | "location" | "url" | "description" | "salary">) {
  const [resume, confirmed, cycle, db] = await Promise.all([latestResume(userId), confirmedSkills(userId), activeCycle(userId), getDb()]);
  const match = resume ? matchJob(resume.parsed, readJob(input.title, input.description), confirmed) : null;
  const [row] = await db
    .insert(t)
    .values({ ...input, userId, cycleId: cycle.id, match, matchScore: match?.score ?? null })
    .onConflictDoNothing()
    .returning();
  if (row) {
    await record(userId, "job", `Saved ${input.title} at ${input.company}`, `/dashboard/jobs/${row.id}`);
    return row;
  }
  return (await db.query.job.findFirst({ where: and(eq(t.userId, userId), eq(t.listingKey, input.listingKey)) }))!;
}

export async function saveListing(userId: string, listingId: string) {
  const l = await getListing(listingId);
  if (!l) throw new AppError("That listing has expired. Search again.", 404);
  return insertJob(userId, { listingKey: l.id, source: l.source, title: l.title, company: l.company, location: l.location, url: l.url, description: l.description, salary: l.salary });
}

export const pastedJob = z.object({
  title: z.string().trim().min(2, "Add the job title.").max(160),
  company: z.string().trim().min(1, "Add the company.").max(120),
  url: z
    .string()
    .trim()
    .max(600)
    .refine((v) => !v || /^https?:\/\/\S+$/i.test(v), "The link should start with https://"),
  description: z.string().trim().min(80, "Paste the whole job description. There's too little to compare.").max(20_000),
});

export async function addPastedJob(userId: string, input: z.infer<typeof pastedJob>) {
  return insertJob(userId, { ...input, url: input.url || null, listingKey: `own:${crypto.randomUUID()}`, source: "own", location: "", salary: null });
}

/** Scores a tracked job again after the resume or confirmed skills changed. */
export async function rematch(userId: string, id: string) {
  const [row, resume, confirmed, db] = await Promise.all([getJob(userId, id), latestResume(userId), confirmedSkills(userId), getDb()]);
  if (!resume) throw new AppError("Add your resume first.");
  const match = matchJob(resume.parsed, readJob(row.title, row.description), confirmed);
  await db.update(t).set({ match, matchScore: match.score }).where(eq(t.id, row.id));
}

export async function setJobStatus(userId: string, id: string, status: JobStatus) {
  const row = await getJob(userId, id);
  const db = await getDb();
  const applied = status !== "saved" && status !== "closed";
  await db
    .update(t)
    .set({ status, appliedAt: status === "saved" ? null : (row.appliedAt ?? (applied ? new Date() : null)) })
    .where(eq(t.id, row.id));
  if (status !== row.status && status !== "saved") {
    const verb = { applied: "Applied to", interviewing: "Interviewing for", offer: "Got an offer for", closed: "Closed" }[status];
    await record(userId, "job", `${verb} ${row.title} at ${row.company}`, `/dashboard/jobs/${id}`);
  }
}

export async function setJobNotes(userId: string, id: string, notes: string) {
  await getJob(userId, id);
  const db = await getDb();
  await db.update(t).set({ notes: notes.slice(0, 5000) }).where(and(eq(t.id, id), eq(t.userId, userId)));
}

export async function setCoverLetter(userId: string, id: string, coverLetter: string) {
  await getJob(userId, id);
  const db = await getDb();
  await db.update(t).set({ coverLetter: coverLetter.slice(0, 8000), coverLetterBy: "you" }).where(and(eq(t.id, id), eq(t.userId, userId)));
}

export async function removeJob(userId: string, id: string) {
  const db = await getDb();
  await db.delete(t).where(and(eq(t.id, id), eq(t.userId, userId)));
}

export const jobBias = (job: Pick<Job, "description">) => findBias(job.description);

/** Drafts a letter from the person's own strongest matching lines. */
export async function draftCoverLetter(userId: string, id: string) {
  const [row, resume] = await Promise.all([getJob(userId, id), latestResume(userId)]);
  if (!resume) throw new AppError("Add your resume first, so the letter has something true to say.");
  await limit("ai", userId);
  const p = resume.parsed;
  const ai = await generateJson({
    schema: z.object({ letter: z.string() }),
    system:
      "Write a cover letter of 150 to 200 words in the first person. Four short paragraphs: why this company in particular, one result from the resume that fits what the ad needs, one more skill they ask for with where it was used, and a closing line suggesting a call. Plain words. No clichés such as 'I am excited to apply' or 'proven track record'. Use only facts from the resume. Write [detail] where something specific is missing.",
    prompt: `${untrusted("resume", resume.rawText.slice(0, 16_000))}\n\n${untrusted("job", `${row.title} at ${row.company}\n\n${row.description.slice(0, 10_000)}`)}`,
  });
  let letter = ai?.letter;
  if (!letter) {
    const proven = (row.match?.matched ?? []).filter((m) => m.proof);
    const first = proven[0];
    const second = proven.find((m) => m.proof !== first?.proof);
    const best = resume.ats.bullets.at(-1)?.text;
    const line = (s: string) => s.replace(/[.\s]+$/, "").replace(/^./, (c) => c.toLowerCase());
    letter = [
      `Dear hiring team at ${row.company},`,
      `I'm applying for the ${roleTitle(row.title)} role because [one specific thing about ${row.company} that you noticed, such as a product, a launch or a customer].`,
      first
        ? `You ask for ${first.skill}. ${p.experience[0]?.org ? `At ${p.experience[0].org}` : "In my most recent work"}, I ${line(first.proof!)}.`
        : best
          ? `The work I'd point to first: I ${line(best)}.`
          : "[One result you're proud of, with a number.]",
      second ? `You also mention ${second.skill}. I ${line(second.proof!)}.` : null,
      `I'd like to talk about how I could help with [the first problem this role will solve]. I'm free for a call this week or next.`,
      `Regards,\n${p.contact.name ?? "[Your name]"}`,
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  const db = await getDb();
  await db.update(t).set({ coverLetter: letter, coverLetterBy: ai ? "ai" : "built-in" }).where(eq(t.id, row.id));
  return letter;
}
