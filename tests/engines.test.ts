import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { auditResume } from "@/server/engines/ats";
import { findBias } from "@/server/engines/bias";
import { reviewBullet } from "@/server/engines/bullets";
import { viewCycle, type CycleFacts } from "@/server/engines/cycle";
import { integrityScore, planInterview, reportInterview, scoreAnswer } from "@/server/engines/interview";
import { matchJob, readJob } from "@/server/engines/jd-match";
import { draftPortfolio } from "@/server/engines/portfolio";
import { QUESTIONS } from "@/server/engines/question-bank";
import { findDates, parseResume } from "@/server/engines/resume-parser";
import { analyseSkills } from "@/server/engines/skills-gap";
import { extractSkills, findRole, findSkill, ROLES } from "@/server/engines/taxonomy";
import { htmlToText, joinWrapped, roleTitle } from "@/server/engines/text";
import { GOOD, NOW, onePage, WEAK, WRAPPED } from "./fixtures/resumes";

const good = parseResume(GOOD, onePage, NOW);
const weak = parseResume(WEAK, onePage, NOW);
const wrapped = parseResume(WRAPPED, onePage, NOW);
const names = (text: string) => extractSkills(text).map((h) => h.skill.name);

describe("taxonomy", () => {
  it("knows every skill its roles name", () => {
    for (const r of ROLES) for (const s of [...r.core, ...r.useful, ...r.bonus]) expect(findSkill(s)?.name, `${r.name}: ${s}`).toBe(s);
  });
  it("matches symbols and aliases", () => {
    expect(names("Skills: C++, C#, .NET, Node.js, k8s")).toEqual(["C++", "C#", ".NET", "Node.js", "Kubernetes"]);
  });
  it("doesn't mistake everyday words for skills", () => {
    expect(names("I will go to market and react quickly to express concerns")).toEqual(["Product Strategy"]);
    expect(names("You'll excel here. Work with the rest of the team, German level C1, spark joy, lean on us")).toEqual([]);
    expect(names("Vitamin C and R rated films go swift")).not.toContain("Swift");
  });
  it("reads them mid-sentence when capitalised", () => {
    expect(names("Strong React and TypeScript, some Go services. Our Go to market plan")).toEqual(["React", "TypeScript", "Go", "Product Strategy"]);
  });
  it("does count them in a list", () => {
    expect(names("Languages: Go, R, C, Swift")).toEqual(["Go", "R", "C", "Swift"]);
  });
  it("reads job titles with level words", () => {
    expect(findRole("Senior React Developer (Remote)")?.name).toBe("Frontend Developer");
    expect(findRole("Sr. Data Scientist II")?.name).toBe("Data Scientist");
    expect(findRole("Lead Frontend Engineer, Payments")?.name).toBe("Frontend Developer");
    expect(findRole("Astronaut")).toBeUndefined();
  });
});

describe("resume parser", () => {
  it("reads contact details", () => {
    expect(good.contact).toMatchObject({ name: "Meera Iyer", email: "meera.iyer@example.com", location: "Pune, India" });
    expect(good.contact.phone).toContain("98765");
    expect(good.contact.links.map((l) => l.kind)).toEqual(["linkedin", "github"]);
  });
  it("splits jobs, titles, employers and bullets", () => {
    expect(good.experience.map((e) => [e.title, e.org, e.bullets.length])).toEqual([
      ["Frontend Developer", "Lumen Retail", 3],
      ["Junior Web Developer", "Orchard Labs", 2],
    ]);
    expect(good.experience[0].dates?.current).toBe(true);
    expect(good.projects[0]).toMatchObject({ title: "Bus Tracker" });
    expect(good.years).toBeCloseTo(4.1, 1);
  });
  it("joins wrapped bullets and finds a header after them", () => {
    expect(wrapped.experience.map((e) => [e.title, e.org])).toEqual([
      ["Data Analyst", "Northwind Ltd"],
      ["Marketing Intern", "Brightside Media"],
    ]);
    expect(wrapped.experience[0].bullets[0]).toMatch(/regional team stopped copying numbers/);
    expect(wrapped.education[0]).toMatchObject({ school: "University of Mumbai", year: 2020 });
  });
  it("separates proven skills from listed ones", () => {
    const by = Object.fromEntries(good.skills.map((s) => [s.name, s]));
    expect(by.React.proof.length).toBeGreaterThan(0);
    expect(by.Figma.listed).toBe(true);
    expect(by.Figma.proof).toEqual([]);
  });
  it("handles jobs without dates and creative headings", () => {
    expect(weak.experience.map((e) => e.org)).toEqual(["Acme Corp", "Beta Ltd"]);
    expect(weak.sections.filter((s) => !s.standard).map((s) => s.heading)).toEqual(["My Journey", "My Toolbox"]);
  });
  it("counts overlapping jobs once", () => {
    const p = parseResume("Experience\nEngineer | A\nJan 2020 - Dec 2021\n• x\nEngineer | B\nJan 2021 - Dec 2022\n• y", onePage, NOW);
    expect(p.years).toBe(3);
  });
  it("reads date formats", () => {
    expect(findDates("Sept 2020 to March 2021", NOW)).toMatchObject({ styles: ["Jan 2024", "January 2024"] });
    expect(findDates("04/2019 - present", NOW)?.current).toBe(true);
    expect(findDates("Raised revenue by 20%", NOW)).toBeNull();
  });
  it("survives empty and hostile input", () => {
    expect(parseResume("", onePage, NOW).experience).toEqual([]);
    const start = Date.now();
    parseResume("a ".repeat(60_000) + "\n" + "- ".repeat(20_000) + "\n" + "1".repeat(50_000), onePage, NOW);
    expect(Date.now() - start).toBeLessThan(2000);
  });
});

describe("ATS score", () => {
  const top = auditResume(good, GOOD, "Frontend Developer");
  const low = auditResume(weak, WEAK, "Backend Developer");
  it("passes a strong resume and rejects a weak one", () => {
    expect(top.score).toBeGreaterThanOrEqual(85);
    expect(top.verdict).toBe("Pass");
    expect(low.score).toBeLessThan(55);
    expect(low.verdict).not.toBe("Pass");
  });
  it("adds up", () => {
    for (const r of [top, low]) {
      expect(r.checks.reduce((n, c) => n + c.points, 0)).toBe(r.score);
      expect(r.checks.reduce((n, c) => n + c.max, 0)).toBe(100);
    }
  });
  it("explains itself with evidence", () => {
    const titles = low.issues.map((i) => i.title).join("\n");
    expect(titles).toMatch(/date of birth/);
    expect(titles).toMatch(/No phone number/);
    expect(titles).toMatch(/heading software won't recognise/);
    expect(titles).toMatch(/without dates/);
    expect(low.issues.find((i) => i.check === "symbols")?.evidence).toContain("➤");
    expect(low.next).toHaveLength(3);
  });
  it("scores a scanned file zero and penalises columns", () => {
    expect(auditResume(good, GOOD, null).score).toBeGreaterThan(auditResume({ ...good, layout: { ...onePage, columns: 2 } }, GOOD, null).score);
    const scan = auditResume({ ...good, layout: { ...onePage, scanned: true } }, "", null);
    expect(scan).toMatchObject({ score: 0, verdict: "Reject" });
  });
  it("is the same every time", () => expect(auditResume(good, GOOD, "Frontend Developer")).toEqual(top));
});

describe("bullets", () => {
  it("rewrites a duty as an action without inventing a number", () => {
    const r = reviewBullet("Responsible for managing the backend");
    expect(r.rewrite).toMatch(/^Managed the backend/);
    expect(r.rewrite).toContain("[result");
    expect(r.rewrite!.replace(/\[.*?\]/g, "")).not.toMatch(/\d/);
  });
  it("handles verb forms", () => {
    expect(reviewBullet("Responsible for building tools for the finance team").rewrite).toMatch(/^Built tools/);
    expect(reviewBullet("Involved in planning the yearly student conference").rewrite).toMatch(/^Planned/);
    expect(reviewBullet("Tasked with studying customer churn across regions").rewrite).toMatch(/^Studied/);
  });
  it("leaves a good bullet alone", () => {
    const r = reviewBullet("Reduced build time by 40% by caching dependencies in GitHub Actions");
    expect(r).toMatchObject({ score: 100, problems: [], rewrite: null });
  });
});

describe("bias", () => {
  it("finds loaded wording by category", () => {
    const r = findBias("We want a young and energetic rockstar, native English speaker, from a tier-1 college. Culture fit matters. Good-looking.");
    expect(new Set(r.flags.map((f) => f.category))).toEqual(
      new Set(["Age", "Gender-coded language", "Racial or ethnic", "Educational credentials", "Cultural fit", "Physical appearance"]),
    );
    expect(r.score).toBeLessThan(40);
  });
  it("leaves neutral text alone", () => {
    expect(findBias("You will build APIs with a small team and mentor two engineers.").flags).toEqual([]);
  });
});

const AD = `About the role
We are hiring a frontend developer to build our customer dashboard. You will work with designers on the dashboard and own accessibility.

Requirements
• 3+ years of experience
• Strong React and TypeScript
• GraphQL
• Unit testing

Nice to have
• Next.js
• Kubernetes

Benefits
• We use Figma for our holiday cards`;

describe("job match", () => {
  const needs = readJob("Frontend Developer", AD);
  const report = matchJob(good, needs);
  it("separates must-haves from extras and ignores perks", () => {
    const by = Object.fromEntries(needs.requirements.map((r) => [r.skill, r.must]));
    expect(by).toMatchObject({ React: true, TypeScript: true, GraphQL: true, "Next.js": false, Kubernetes: false });
    expect(by.Figma).toBeUndefined();
    expect(needs.years).toBe(3);
  });
  it("ranks people sensibly", () => {
    expect(report.score).toBeGreaterThan(65);
    expect(matchJob(weak, needs).score).toBeLessThan(40);
    expect(report.missing.find((m) => m.skill === "GraphQL")?.must).toBe(true);
    expect(report.edits.length).toBeGreaterThan(0);
  });
  it("credits skills the person confirmed", () => {
    expect(matchJob(good, needs, ["GraphQL"]).score).toBeGreaterThan(report.score);
  });
  it("ignores years that aren't about the candidate", () => {
    expect(readJob("Clerk", "We have 20 years of history.\nYou bring 2-4 years of experience.").years).toBe(2);
  });
  it("copes with an ad that names nothing", () => {
    const r = matchJob(good, readJob("Something", "Come and join us."));
    expect(r.score).toBeGreaterThan(20);
    expect(r.score).toBeLessThan(50);
  });
});

describe("skills gap", () => {
  const base = { role: "Frontend Developer", resume: good, confirmed: [], hoursPerWeek: 6 };
  it("marks proven, listed and missing", () => {
    const r = analyseSkills(base)!;
    const by = Object.fromEntries(r.rows.map((x) => [x.skill, x.state]));
    expect(by).toMatchObject({ React: "proven", "Web Accessibility": "listed", Playwright: "missing" });
    expect(r.score).toBeGreaterThan(75);
    expect(r.path.every((p) => p.weeks >= 1)).toBe(true);
  });
  it("uses demand and interview evidence", () => {
    const r = analyseSkills({ ...base, interview: { "Web Accessibility": 82 }, market: { listings: 20, readAt: "2026-06-01", share: { React: 0.9 } } })!;
    expect(r.rows.find((x) => x.skill === "Web Accessibility")?.state).toBe("proven");
    expect(r.rows.find((x) => x.skill === "React")?.demand).toBe(90);
  });
  it("hides demand when too few listings were read", () => {
    expect(analyseSkills({ ...base, market: { listings: 3, readAt: "", share: {} } })!.market).toBeNull();
  });
  it("works without a resume and refuses unknown roles", () => {
    expect(analyseSkills({ ...base, resume: null })!.score).toBe(0);
    expect(analyseSkills({ ...base, role: "Astronaut" })).toBeNull();
  });
});

describe("interview", () => {
  const plan = (over = {}) => planInterview({ role: "Frontend Developer", level: "mid", kind: "mixed", count: 6, focus: [], resume: good, recent: [], seed: "s1", ...over });
  it("has a well-formed bank", () => {
    expect(QUESTIONS.length).toBeGreaterThan(75);
    for (const q of QUESTIONS) {
      expect(q.points.length, q.prompt).toBeGreaterThanOrEqual(3);
      expect(q.outline, q.prompt).toBeTruthy();
      expect(q.points.every((p) => p.label && p.any.length), q.prompt).toBe(true);
      if (q.kind !== "behavioural") expect(findSkill(q.skill), q.skill).toBeTruthy();
    }
  });
  it("plans the right number without repeats, for every role and kind", () => {
    for (const role of [...ROLES.map((r) => r.name), "Astronaut"])
      for (const kind of ["mixed", "technical", "behavioural"] as const)
        for (const count of [3, 6, 10]) {
          const qs = planInterview({ role, level: "entry", kind, count, focus: [], resume: null, recent: [], seed: role });
          expect(qs.length, `${role} ${kind} ${count}`).toBe(count);
          expect(new Set(qs.map((q) => q.prompt)).size).toBe(qs.length);
        }
  });
  it("is reproducible, varies by seed, and quotes the resume", () => {
    expect(plan()).toEqual(plan());
    expect(plan({ seed: "s2" }).map((q) => q.prompt)).not.toEqual(plan().map((q) => q.prompt));
    expect(plan().some((q) => q.prompt.startsWith("Your resume says"))).toBe(true);
  });
  it("tests the focus skills first and avoids recent questions", () => {
    expect(plan({ focus: ["GraphQL"], kind: "technical" })[0].rubric.skill).toBe("GraphQL");
    const first = plan({ kind: "behavioural" }).map((q) => q.prompt);
    const second = plan({ kind: "behavioural", recent: first, count: 4 }).map((q) => q.prompt);
    expect(second.filter((p) => first.includes(p) && !/background|resume says/.test(p))).toEqual([]);
  });

  const q = QUESTIONS.find((x) => x.prompt.startsWith("Tell me about a time you disagreed"))!;
  const score = (a: string) => scoreAnswer({ kind: q.kind, prompt: q.prompt, rubric: q }, a);
  const strong =
    "Last year at my internship a teammate wanted to rewrite our payments page in a new framework two weeks before launch. I disagreed because the deadline was fixed and we had 14 open bugs. I asked him to show me what worried him, and he explained that the old code made each change take about 3 days. I understood his view, so I suggested we split it: I fixed the 5 worst bugs, and he rebuilt only the card form. We agreed on that with our manager. As a result we launched on time and support tickets dropped by 40% in the first month. I learned to ask what the other person is protecting before I argue. We still work together, and I use that question often now.";
  it("orders answers by quality", () => {
    const mid = score("I once disagreed with a teammate about a design. We talked about it and listened to each other, and then we decided to go with a compromise that worked for everyone on the team in the end.");
    expect(score(strong).score).toBeGreaterThan(80);
    expect(mid.score).toBeLessThan(65);
    expect(mid.score).toBeGreaterThan(25);
    expect(score("We just talked.").score).toBeLessThanOrEqual(15);
    expect(score("I don't know").score).toBe(0);
    expect(score("").score).toBe(0);
  });
  it("isn't fooled by stuffing, repetition or echoing the question", () => {
    expect(score("disagree listen agreed result compromise data ".repeat(12)).score).toBeLessThanOrEqual(25);
    expect(score(`${q.prompt} `.repeat(6)).score).toBeLessThanOrEqual(20);
  });
  it("reports strongest, weakest and per-skill scores", () => {
    const answers = [
      { kind: q.kind, prompt: q.prompt, skill: "Teamwork", score: score(strong) },
      { kind: q.kind, prompt: "Second", skill: "React", score: score("I don't know") },
    ];
    const r = reportInterview("Frontend Developer", answers);
    expect(r.strongest?.question).toBe(q.prompt);
    expect(r.weakest?.question).toBe("Second");
    expect(r.skills.React).toBe(0);
    expect(r.askThem).toMatch(/\?$/);
  });
  it("forgives one slip and not a pattern", () => {
    expect(integrityScore([])).toBe(100);
    expect(integrityScore([{ type: "tab_hidden" }])).toBe(94);
    expect(integrityScore(Array(4).fill({ type: "tab_hidden" }))).toBe(52);
    expect(integrityScore(Array(50).fill({ type: "paste" }))).toBeGreaterThanOrEqual(0);
  });
});

describe("cycle", () => {
  const empty: CycleFacts = { targetRole: null, atsScore: null, previousAts: null, skillsScore: null, tasksTotal: 0, tasksDone: 0, jobsSaved: 0, jobsApplied: 0, bestMatch: null, interviewsDone: 0, interviewScore: null };
  it("starts at the resume with zero readiness", () => {
    expect(viewCycle(empty)).toMatchObject({ current: "resume", readiness: 0, complete: false });
  });
  it("moves on as evidence arrives and ends complete", () => {
    expect(viewCycle({ ...empty, atsScore: 80 }).current).toBe("skills");
    const all = viewCycle({ targetRole: "X", atsScore: 80, previousAts: null, skillsScore: 70, tasksTotal: 5, tasksDone: 3, jobsSaved: 2, jobsApplied: 1, bestMatch: 72, interviewsDone: 1, interviewScore: 65 });
    expect(all).toMatchObject({ complete: true, current: null });
    expect(all.readiness).toBeGreaterThan(60);
  });
  it("lets people do stages out of order", () => {
    const v = viewCycle({ ...empty, interviewsDone: 1, interviewScore: 50 });
    expect(v.current).toBe("resume");
    expect(v.stages.find((s) => s.id === "interview")?.state).toBe("done");
  });
});

describe("helpers", () => {
  it("turns listing HTML into text and drops scripts", () => {
    expect(htmlToText("<p>Hi &amp; hello</p><ul><li>One</li><li>Two</li></ul><script>alert(1)</script>")).toBe("Hi & hello\n\n• One\n\n• Two");
  });
  it("drafts a portfolio without private details showing", () => {
    const p = draftPortfolio(good, "x", null);
    expect(p).toMatchObject({ name: "Meera Iyer", showEmail: false });
    expect(JSON.stringify(p)).not.toContain("98765");
  });
});

describe("text helpers", () => {
  it("rejoins wrapped lines without mangling hyphens", () => {
    expect(joinWrapped("raised sign-", "ups by 18%")).toBe("raised sign-ups by 18%");
    expect(joinWrapped("led full-", "stack work")).toBe("led full-stack work");
    expect(joinWrapped("software develop-", "ment")).toBe("software development");
    expect(joinWrapped("2019 -", "2023")).toBe("2019 - 2023");
  });
  it("finds the role inside an advert's title", () => {
    expect(roleTitle("Frontend Developer - Fully Remote | Upto $85/hr")).toBe("Frontend Developer");
    expect(roleTitle("Senior SDE (Full Stack - Frontend Heavy ) (Special Projects)")).toBe("Senior SDE");
    expect(roleTitle("Back-End Engineer")).toBe("Back-End Engineer");
    expect(roleTitle("QA | Remote")).toBe("QA | Remote");
  });
  it("splits a degree from its school", () => {
    const edu = parseResume("Asha Verma\nasha@example.com\n\nEducation\nB.Tech in Computer Science, Delhi Technological University\n2019 - 2023\n", onePage, NOW).education;
    expect(edu).toHaveLength(1);
    expect(edu[0]).toMatchObject({ degree: "B.Tech in Computer Science", school: "Delhi Technological University" });
  });
});

describe("what reaches the browser", () => {
  it("keeps the question bank and its marking notes on the server", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f));
    const leaks = files.filter((f) => {
      const code = readFileSync(`src/${f}`, "utf8");
      return /^"use client"/.test(code) && /^import (?!type)[^;]*"@\/server\/(?:engines\/(?:interview|question-bank|coach)|services|db|ai|auth|env)/m.test(code);
    });
    expect(leaks).toEqual([]);
  });
});
