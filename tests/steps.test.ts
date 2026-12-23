import { describe, expect, it } from "vitest";
import { ruleCoach, type CoachContext } from "@/server/engines/coach";
import { auditResume } from "@/server/engines/ats";
import { parseResume } from "@/server/engines/resume-parser";
import { interviewSteps, jobsSteps, planSteps, resumeSteps, skillsSteps } from "@/server/engines/steps";
import { CHECKED, KINDS, SCHEMES, SITUATIONS, SUPPORT_COUNTRIES, supportFor } from "@/server/engines/support";

const states = (steps: { state: string }[]) => steps.map((s) => s.state).join(" ");

describe("steps inside a stage", () => {
  it("starts at the first step and marks what completes the stage", () => {
    const all = [resumeSteps(null), skillsSteps({ role: null, hasResume: false, report: null, stale: false }), planSteps({ total: 0, done: 0, rescored: false }), jobsSteps({ tracked: 0, letters: 0, applied: 0, replies: 0 }), interviewSteps({ finished: 0, best: null, secure: 0 })];
    for (const steps of all) {
      expect(steps[0].state).toBe("now");
      expect(steps.slice(1).every((s) => s.state === "later")).toBe(true);
      expect(steps.filter((s) => s.closes)).toHaveLength(1);
    }
  });

  it("points at the earliest unfinished step even when a later one is done", () => {
    expect(states(jobsSteps({ tracked: 3, letters: 0, applied: 1, replies: 0 }))).toBe("done now done later");
    expect(states(planSteps({ total: 5, done: 1, rescored: false }))).toBe("done done now later");
  });

  it("counts three finished tasks as the stage done, and a score of 70 as the interview target", () => {
    expect(planSteps({ total: 5, done: 3, rescored: false })[2].state).toBe("done");
    expect(interviewSteps({ finished: 1, best: 69, secure: 0 })[1].state).toBe("now");
    expect(interviewSteps({ finished: 1, best: 70, secure: 0 })[1].state).toBe("done");
  });

  it("reads the resume steps off the real report", () => {
    const text = "Sam Roe\nsam@example.com\n\nExperience\nAssistant, Shop, 2022 - 2023\n- Responsible for the till\n- Helped with stock\n\nEducation\nBA History, 2021";
    const report = auditResume(parseResume(text, { format: "docx", pages: 1, columns: 1, tables: false, images: 0, scanned: false }, new Date("2026-06-01")), text, null);
    const steps = resumeSteps(report);
    expect(steps[0].state).toBe("done");
    expect(steps[0].detail).toContain(String(report.score));
    expect(steps[3].state).toBe("later");
    expect(states(steps)).toContain("now");
  });

  it("asks for a new comparison when the resume is newer than the last one", () => {
    const report = { score: 80, rows: [] } as unknown as Parameters<typeof skillsSteps>[0]["report"];
    expect(skillsSteps({ role: "Data Analyst", hasResume: true, report, stale: true })[1].state).toBe("now");
    expect(skillsSteps({ role: "Data Analyst", hasResume: true, report, stale: false })[1].state).toBe("done");
  });
});

describe("funding", () => {
  it("lists every scheme with what a person needs to decide", () => {
    expect(new Set(SCHEMES.map((s) => s.id)).size).toBe(SCHEMES.length);
    for (const s of SCHEMES) {
      expect(s.gives.length, s.id).toBeGreaterThan(20);
      expect(s.who.length, s.id).toBeGreaterThan(0);
      expect(s.start.length, s.id).toBeGreaterThan(10);
      expect(s.for.length, s.id).toBeGreaterThan(0);
      expect(KINDS[s.kind], s.id).toBeTruthy();
      for (const link of [s.url, s.source]) if (link) expect(new URL(link).protocol, s.id).toBe("https:");
    }
    expect(Number.isNaN(Date.parse(CHECKED))).toBe(false);
  });

  it("matches the country however it is typed, and nothing for one it doesn't cover", () => {
    expect(supportFor(" india ", null)).toEqual(supportFor("India", null));
    expect(supportFor("India", null).every((s) => s.country === "India")).toBe(true);
    expect(supportFor("Atlantis", null)).toEqual([]);
    expect(supportFor(null, null)).toEqual([]);
  });

  it("keeps only schemes for the chosen situation", () => {
    for (const c of SUPPORT_COUNTRIES) for (const { id } of SITUATIONS) expect(supportFor(c, id).every((s) => s.for.includes(id))).toBe(true);
    const business = supportFor("India", "business").map((s) => s.name).join();
    expect(business).toContain("PMEGP");
    expect(business).not.toContain("Internship");
  });

  it("is where the coach sends a question about money for training", () => {
    for (const q of ["Can I get training paid for?", "Are there any subsidies I can apply for?", "I can't afford a course"]) expect(ruleCoach(q, {} as CoachContext)).toContain("Funding tab");
  });
});
