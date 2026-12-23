import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { schema, type Db } from "@/server/db";
import * as account from "@/server/services/account";
import * as coach from "@/server/services/coach";
import * as cycles from "@/server/services/cycle";
import { fromText } from "@/server/services/extract";
import * as interviews from "@/server/services/interview";
import * as jobs from "@/server/services/jobs";
import * as plan from "@/server/services/plan";
import * as portfolio from "@/server/services/portfolio";
import { take } from "@/server/services/rate-limit";
import * as users from "@/server/services/user";
import * as profiles from "@/server/services/profile";
import * as resumes from "@/server/services/resume";
import * as reviews from "@/server/services/review";
import * as skills from "@/server/services/skills";
import { GOOD, WEAK } from "./fixtures/resumes";
import { addUser, fakeFeeds, freshDb } from "./helpers";

let db: Db;
let meera: { id: string; name: string };
let rahul: { id: string; name: string };
const add = (userId: string, text = GOOD) => resumes.addResume(userId, { fileName: "resume.pdf", ...fromText(text) });
const answer = "I once had to fix a slow page because users complained. First I measured it with Lighthouse, then I split the bundle. As a result it loaded in 1.6 seconds instead of 4.1, and I learned to measure first. I chose that over caching because the bundle was the real cost.";

beforeEach(async () => {
  db = await freshDb();
  meera = await addUser(db, "Meera");
  rahul = await addUser(db, "Rahul");
  fakeFeeds();
});

async function runInterview(userId: string, over: Partial<Parameters<typeof interviews.createInterview>[1]> = {}) {
  const id = await interviews.createInterview(userId, { role: "Frontend Developer", kind: "mixed", count: 3, secure: true, jobId: null, ...over });
  const { seat } = await interviews.openInterview(userId, id, null);
  for (let q = await interviews.nextQuestion(userId, id, seat); q; q = await interviews.nextQuestion(userId, id, seat))
    await interviews.submitAnswer(userId, id, seat, q.id, answer);
  await interviews.finishInterview(userId, id, seat);
  return id;
}

describe("connecting a Clerk sign-in to an account", () => {
  const who = (clerkId: string, over: Partial<users.Identity> = {}): users.Identity => ({ clerkId, name: "Asha Rao", email: "asha@example.com", phone: null, image: null, ...over });

  it("makes one account on the first visit, even when two pages load together", async () => {
    const [a, b] = await Promise.all([users.connect(who("c1")), users.connect(who("c1"))]);
    expect(a.id).toBe(b.id);
    expect((await users.findByClerkId("c1"))?.name).toBe("Asha Rao");
  });

  it("gives an account from before Clerk back to its owner, whatever the capitals", async () => {
    const back = await users.connect(who("c2", { email: "User-Meera@Example.com" }));
    expect(back.id).toBe(meera.id);
  });

  it("never hands over an account that is already claimed", async () => {
    const first = await users.connect(who("c3"));
    const second = await users.connect(who("c4"));
    expect(second.id).not.toBe(first.id);
  });

  it("doesn't match on a missing email, and takes people who only have a phone", async () => {
    await db.insert(schema.user).values({ id: "no-email", name: "Old", email: null });
    const a = await users.connect(who("c5", { name: null, email: null, phone: "+15555550100" }));
    const b = await users.connect(who("c6", { name: null, email: null, phone: "+15555550101" }));
    expect(new Set([a.id, b.id, "no-email"]).size).toBe(3);
    expect(a).toMatchObject({ name: "New member", email: null, phone: "+15555550100" });
  });

  it("reads details again after ten minutes", async () => {
    const row = await users.connect(who("c7"));
    expect(users.isStale(row)).toBe(false);
    expect(users.isStale({ syncedAt: new Date(Date.now() - 11 * 60_000) })).toBe(true);
    expect((await users.refresh(row.id, who("c7", { name: "Asha R", email: "new@example.com" })))?.email).toBe("new@example.com");
  });
});

describe("the full cycle", () => {
  it("runs from resume to interview, closes, and starts the next one", async () => {
    await profiles.updateProfile(meera.id, { targetRole: "Frontend Developer" });
    expect((await cycles.currentCycle(meera.id)).view.current).toBe("resume");
    await expect(cycles.completeCycle(meera.id)).rejects.toThrow(/Finish all five/);

    const resume = await add(meera.id);
    expect(resume.version).toBe(1);
    expect((await cycles.currentCycle(meera.id)).view.current).toBe("skills");

    const check = await skills.runSkillCheck(meera.id);
    expect(check.report.market?.listings).toBeGreaterThanOrEqual(8);
    expect(check.report.rows.find((r) => r.skill === "React")?.demand).toBeGreaterThan(80);
    expect((await cycles.currentCycle(meera.id)).view.current).toBe("plan");

    const tasks = await plan.listTasks(meera.id);
    expect(tasks.length).toBeGreaterThanOrEqual(3);
    for (const t of tasks.slice(0, 3)) await plan.setTaskStatus(meera.id, t.id, "done");
    expect((await cycles.currentCycle(meera.id)).view.current).toBe("jobs");

    const found = await jobs.findJobs(meera.id, {});
    expect(found.listings[0].title).toMatch(/Frontend/);
    expect(found.listings.some((l) => l.title === "Bad link")).toBe(false);
    const saved = await jobs.saveListing(meera.id, "himalayas:https://example.com/jobs/1");
    expect(saved.match?.missing.map((m) => m.skill)).toContain("GraphQL");
    await jobs.setJobStatus(meera.id, saved.id, "applied");
    expect((await cycles.currentCycle(meera.id)).view.current).toBe("interview");

    const id = await runInterview(meera.id, { jobId: saved.id });
    const report = await interviews.getInterviewReport(meera.id, id);
    expect(report.status).toBe("completed");
    expect(report.score).toBeGreaterThan(30);
    expect(report.integrityScore).toBe(100);

    const done = await cycles.currentCycle(meera.id);
    expect(done.view.complete).toBe(true);
    expect(await cycles.completeCycle(meera.id)).toBe(2);
    const next = await cycles.currentCycle(meera.id);
    expect(next).toMatchObject({ number: 2, facts: { atsScore: null, previousAts: resume.atsScore } });
    expect((await cycles.cycleHistory(meera.id))[0].snapshot?.readiness).toBe(done.view.readiness);
  });
});

describe("plan follows the evidence", () => {
  it("ticks off resume fixes only when a new version proves them", async () => {
    await add(rahul.id, WEAK);
    const open = (await plan.listTasks(rahul.id)).filter((t) => t.source === "resume");
    expect(open.map((t) => t.title)).toContain("No phone number");
    await add(rahul.id, WEAK.replace("rahul@example.com", "rahul@example.com | +91 98765 43210"));
    const after = await plan.listTasks(rahul.id);
    expect(after.find((t) => t.title === "No phone number")?.status).toBe("done");
    expect(after.find((t) => t.title === "Unusual bullet symbols")?.status).toBe("todo");
  });
  it("reopens a fix that came undone", async () => {
    await add(rahul.id, WEAK);
    const task = (await plan.listTasks(rahul.id)).find((t) => t.title === "No phone number")!;
    await plan.setTaskStatus(rahul.id, task.id, "done");
    await add(rahul.id, WEAK);
    expect((await plan.listTasks(rahul.id)).find((t) => t.id === task.id)?.status).toBe("todo");
  });
  it("drops skill tasks from an old target role and never marks them done", async () => {
    await add(meera.id);
    await skills.runSkillCheck(meera.id, "DevOps Engineer");
    expect((await plan.listTasks(meera.id)).map((t) => t.skill)).toContain("Docker");
    await skills.runSkillCheck(meera.id, "UI/UX Designer");
    const now = await plan.listTasks(meera.id);
    expect(now.map((t) => t.skill)).not.toContain("Docker");
    expect(now.filter((t) => t.source === "skills" && t.status === "done")).toEqual([]);
  });
  it("doesn't duplicate tasks when a check runs twice", async () => {
    await add(meera.id);
    await skills.runSkillCheck(meera.id, "Frontend Developer");
    const first = await plan.listTasks(meera.id);
    await skills.runSkillCheck(meera.id, "Frontend Developer");
    expect((await plan.listTasks(meera.id)).length).toBe(first.length);
  });
});

describe("one person can't reach another's data", () => {
  it("refuses every id that belongs to someone else", async () => {
    const resume = await add(meera.id);
    await skills.setSkill(meera.id, "GraphQL", true);
    await plan.addTask(meera.id, { title: "Private", detail: "", hours: 1 });
    const [task] = await plan.listTasks(meera.id);
    await jobs.findJobs(meera.id, { query: "Frontend Developer" });
    const job = await jobs.saveListing(meera.id, "himalayas:https://example.com/jobs/1");
    const id = await interviews.createInterview(meera.id, { role: "Frontend Developer", kind: "mixed", count: 3, secure: true, jobId: null });
    const { seat } = await interviews.openInterview(meera.id, id, null);
    const q = (await interviews.nextQuestion(meera.id, id, seat))!;
    const me = rahul.id;

    await expect(resumes.getResume(me, resume.id)).rejects.toThrow();
    await expect(resumes.reviewWithAi(me, resume.id)).rejects.toThrow();
    await expect(plan.setTaskStatus(me, task.id, "done")).rejects.toThrow();
    for (const attempt of [
      () => jobs.getJob(me, job.id), () => jobs.setJobStatus(me, job.id, "closed"), () => jobs.setJobNotes(me, job.id, "x"),
      () => jobs.setCoverLetter(me, job.id, "x"), () => jobs.draftCoverLetter(me, job.id), () => jobs.rematch(me, job.id),
      () => interviews.createInterview(me, { role: "Frontend Developer", kind: "mixed", count: 3, secure: false, jobId: job.id }),
      () => interviews.openInterview(me, id, null), () => interviews.nextQuestion(me, id, seat), () => interviews.submitAnswer(me, id, seat, q.id, "x"),
      () => interviews.logIntegrity(me, id, seat, "paste"), () => interviews.finishInterview(me, id, seat), () => interviews.getInterviewReport(me, id), () => interviews.interviewStatus(me, id),
    ]) await expect(attempt()).rejects.toThrow();

    await resumes.deleteResume(me, resume.id);
    await plan.removeTask(me, task.id);
    await jobs.removeJob(me, job.id);
    await interviews.removeInterview(me, id);
    expect(await resumes.latestResume(meera.id)).toBeTruthy();
    expect(await plan.listTasks(meera.id)).toContainEqual(expect.objectContaining({ id: task.id }));
    expect(await jobs.listJobs(meera.id)).toHaveLength(1);
    expect(await interviews.listInterviews(meera.id)).toHaveLength(1);

    const mine = JSON.stringify(await account.exportAccount(me));
    expect(mine).not.toContain("Meera");
    expect((await coach.coachContext(me, "Rahul")).resumeText).toBeNull();
  });
  it("deletes everything a person owned when the account goes", async () => {
    await add(meera.id);
    await runInterview(meera.id);
    await db.delete(schema.user).where(eq(schema.user.id, meera.id));
    for (const t of [schema.resume, schema.planTask, schema.cycle, schema.interview, schema.interviewQuestion, schema.activity]) expect(await db.select().from(t)).toEqual([]);
  });
});

describe("secure interview", () => {
  const start = async (secure = true) => {
    const id = await interviews.createInterview(meera.id, { role: "Frontend Developer", kind: "mixed", count: 3, secure, jobId: null });
    const open = await interviews.openInterview(meera.id, id, null);
    return { id, seat: open.seat };
  };
  it("never sends the marking notes or later questions", async () => {
    const { id, seat } = await start();
    const q = await interviews.nextQuestion(meera.id, id, seat);
    expect(Object.keys(q!).sort()).toEqual(["id", "kind", "persona", "position", "prompt", "seconds", "secondsLeft", "total"]);
    const exported = await account.exportAccount(meera.id);
    expect(JSON.stringify(exported)).not.toContain("outline");
    expect((await interviews.submitAnswer(meera.id, id, seat, q!.id, answer)).feedback).toBeNull();
  });
  it("gives feedback straight away in practice mode", async () => {
    const { id, seat } = await start(false);
    const q = await interviews.nextQuestion(meera.id, id, seat);
    expect((await interviews.submitAnswer(meera.id, id, seat, q!.id, answer)).feedback).toMatchObject({ by: "built-in" });
  });
  it("takes one answer per question, even when two arrive together", async () => {
    const { id, seat } = await start();
    const q = (await interviews.nextQuestion(meera.id, id, seat))!;
    const both = await Promise.allSettled([interviews.submitAnswer(meera.id, id, seat, q.id, answer), interviews.submitAnswer(meera.id, id, seat, q.id, "second try")]);
    expect(both.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await expect(interviews.submitAnswer(meera.id, id, seat, q.id, "again")).rejects.toThrow(/already answered/);
  });
  it("refuses to answer a question that hasn't been asked", async () => {
    const { id, seat } = await start();
    const [first] = await db.select().from(schema.interviewQuestion).where(and(eq(schema.interviewQuestion.interviewId, id), eq(schema.interviewQuestion.position, 2)));
    await expect(interviews.submitAnswer(meera.id, id, seat, first.id, answer)).rejects.toThrow(/hasn't been asked/);
  });
  it("keeps the clock running and flags a late answer", async () => {
    const { id, seat } = await start();
    const q = (await interviews.nextQuestion(meera.id, id, seat))!;
    await db.update(schema.interviewQuestion).set({ askedAt: new Date(Date.now() - (q.seconds + 60) * 1000) }).where(eq(schema.interviewQuestion.id, q.id));
    expect((await interviews.nextQuestion(meera.id, id, seat))!.secondsLeft).toBe(0);
    await interviews.submitAnswer(meera.id, id, seat, q.id, answer);
    expect((await interviews.getInterviewReport(meera.id, id)).events.map((e) => e.type)).toEqual(["late_answer"]);
  });
  it("lets one tab hold the interview, forgives a reload and records a takeover", async () => {
    const { id, seat } = await start();
    await interviews.nextQuestion(meera.id, id, seat);
    const reload = await interviews.openInterview(meera.id, id, seat);
    expect((await interviews.getInterviewReport(meera.id, id)).events).toEqual([]);
    expect(reload.question).not.toBeNull();
    const other = await interviews.openInterview(meera.id, id, null);
    await expect(interviews.nextQuestion(meera.id, id, reload.seat)).rejects.toThrow(/another tab/);
    expect((await interviews.getInterviewReport(meera.id, id)).events.map((e) => e.type)).toEqual(["second_tab"]);
    await interviews.logIntegrity(meera.id, id, other.seat, "paste");
    await expect(interviews.logIntegrity(meera.id, id, other.seat, "made_up")).rejects.toThrow();
  });
  it("is closed for good once finished", async () => {
    const id = await runInterview(meera.id);
    await expect(interviews.openInterview(meera.id, id, null)).rejects.toThrow(/ended/);
  });
});

describe("shared behaviour", () => {
  it("creates one cycle when many requests arrive at once", async () => {
    await Promise.all(Array.from({ length: 6 }, () => cycles.activeCycle(meera.id)));
    expect(await db.select().from(schema.cycle)).toHaveLength(1);
  });
  it("numbers simultaneous uploads apart", async () => {
    await Promise.all([add(meera.id), add(meera.id), add(meera.id)]);
    expect((await resumes.resumeVersions(meera.id)).map((r) => r.version)).toEqual([3, 2, 1]);
  });
  it("says so when feeds are down and invents nothing", async () => {
    vi.unstubAllGlobals();
    fakeFeeds("down");
    const r = await jobs.findJobs(meera.id, { query: "Frontend Developer" });
    expect(r.listings).toEqual([]);
    expect(r.sources.every((s) => !s.ok)).toBe(true);
  });
  it("finds office jobs on employers' own boards, in the right country and at the right level", async () => {
    await add(meera.id);
    await db.insert(schema.profile).values({ userId: meera.id, targetRole: "Frontend Developer", level: "entry", country: "India" }).onConflictDoUpdate({ target: schema.profile.userId, set: { level: "entry", country: "India" } });
    const r = await jobs.findJobs(meera.id, { query: "Frontend Developer" });
    const own = r.listings.filter((l) => l.source === "employer");
    expect(own.map((l) => [l.title, l.company, l.location])).toEqual([["Frontend Developer", "Groww", "Bengaluru-VTP"]]);
    expect(own[0]).toMatchObject({ remote: false, exact: true, skills: { have: 2, of: 2 } });
    expect(own[0].description).not.toMatch(/[<&]/);
    // The senior one is counted, and shown when asked for.
    expect(r.hidden).toBe(1);
    const any = await jobs.findJobs(meera.id, { query: "Frontend Developer", level: "any" });
    expect(any.listings.some((l) => l.title === "Senior Frontend Developer")).toBe(true);
    const remote = await jobs.findJobs(meera.id, { query: "Frontend Developer", remoteOnly: true });
    expect(remote.listings.every((l) => l.remote)).toBe(true);
  });
  it("reads a stored resume again when the parser has improved", async () => {
    const row = await add(meera.id);
    await db.update(schema.resume).set({ parsed: { ...row.parsed, parser: undefined, experience: [] }, atsScore: 3 }).where(eq(schema.resume.id, row.id));
    const read = (await resumes.latestResume(meera.id))!;
    expect(read.parsed.experience).toHaveLength(2);
    expect(read.atsScore).toBe(row.atsScore);
  });
  it("reads each feed once and then uses the cache", async () => {
    const calls = fakeFeeds();
    await jobs.findJobs(meera.id, { query: "Frontend Developer" });
    const n = calls.length;
    await jobs.findJobs(rahul.id, { query: "Frontend Developer" });
    expect(calls.length).toBe(n);
  });
  it("stops at the hourly limit", async () => {
    await db.insert(schema.rateLimit).values({ key: `resume:${meera.id}`, count: 20, resetAt: new Date(Date.now() + 60_000) });
    await expect(add(meera.id)).rejects.toMatchObject({ status: 429 });
    await db.update(schema.rateLimit).set({ resetAt: new Date(Date.now() - 1000) });
    await expect(add(meera.id)).resolves.toBeTruthy();
  });
  it("coaches from real results without an AI key", async () => {
    await add(rahul.id, WEAK);
    const say = async (q: string) => { let out = ""; for await (const p of coach.coachReply(rahul, q, "resume")) out += p; return out; };
    expect(await say("Why did I get this score?")).toMatch(/out of 100/);
    expect(await say("Rewrite my weakest bullet")).toMatch(/\*\*After:\*\*/);
    expect(await say("What is the capital of Peru?")).toMatch(/can't answer that one without an AI model/);
    expect(await coach.coachHistory(rahul.id)).toHaveLength(6);
  });
  it("drafts a cover letter from true lines", async () => {
    await add(meera.id);
    await jobs.findJobs(meera.id, { query: "Frontend Developer" });
    const job = await jobs.saveListing(meera.id, "himalayas:https://example.com/jobs/1");
    const letter = await jobs.draftCoverLetter(meera.id, job.id);
    expect(letter).toMatch(/Company 1/);
    expect(letter).toMatch(/checkout in React/);
  });
  it("shows a portfolio only when published and hides the email unless asked", async () => {
    await add(meera.id);
    await portfolio.draftFromResume(meera);
    const row = (await portfolio.getPortfolio(meera.id))!;
    expect(await portfolio.publicPortfolio(row.slug)).toBeNull();
    await portfolio.setPublished(meera.id, true);
    expect((await portfolio.publicPortfolio(row.slug))?.email).toBeNull();
    expect(() => portfolio.portfolioInput.parse({ ...row.content, links: [{ label: "x", url: "javascript:alert(1)" }] })).toThrow();
    const slug = await portfolio.setSlug(meera.id, "Meera Iyer");
    await add(rahul.id, WEAK);
    await portfolio.draftFromResume(rahul);
    await expect(portfolio.setSlug(rahul.id, slug)).rejects.toThrow(/taken/);
  });
});

describe("reviews", () => {
  const words = { name: "Meera I.", detail: "Frontend Developer", text: "The interview practice showed me which answers had no result in them." };
  it("takes one only from someone who has scored a resume", async () => {
    await expect(reviews.saveReview(meera.id, words)).rejects.toThrow(/resume/);
    await add(meera.id);
    await reviews.saveReview(meera.id, words);
    expect(await reviews.myReview(meera.id)).toMatchObject({ name: "Meera I.", approved: false });
    expect(await reviews.myReview(rahul.id)).toBeNull();
  });
  it("shows nothing until it's approved, and hides it again after an edit", async () => {
    await add(meera.id);
    await reviews.saveReview(meera.id, words);
    expect(await reviews.publicReviews()).toEqual([]);
    await db.update(schema.review).set({ approved: true });
    const [shown] = await reviews.publicReviews();
    expect(shown).toMatchObject(words);
    expect(JSON.stringify(shown)).not.toContain(meera.id);
    await reviews.saveReview(meera.id, { ...words, text: "Something else entirely, long enough to be accepted here." });
    expect(await reviews.publicReviews()).toEqual([]);
  });
  it("can be withdrawn, is in the export, and goes with the account", async () => {
    await add(meera.id);
    await reviews.saveReview(meera.id, words);
    expect((await account.exportAccount(meera.id)).review).toMatchObject({ text: words.text });
    await reviews.withdrawReview(rahul.id);
    expect(await reviews.myReview(meera.id)).not.toBeNull();
    await reviews.withdrawReview(meera.id);
    expect(await reviews.myReview(meera.id)).toBeNull();
    await reviews.saveReview(meera.id, words);
    await db.delete(schema.user).where(eq(schema.user.id, meera.id));
    expect(await db.select().from(schema.review)).toEqual([]);
  });
  it("refuses text too short to say anything", () => {
    expect(() => reviews.reviewInput.parse({ ...words, text: "Good app" })).toThrow();
  });
});

describe("limits", () => {
  it("holds when many requests arrive at once", async () => {
    const tries = await Promise.all(Array.from({ length: 12 }, () => take("ai:one", 5, 300)));
    expect(tries.filter((t) => t.allowed)).toHaveLength(5);
    expect(tries.at(-1)!.retryAfter).toBeGreaterThan(0);
    expect((await take("ai:two", 5, 300)).allowed).toBe(true);
  });
});
