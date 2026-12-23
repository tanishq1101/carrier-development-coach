import { describe, expect, it } from "vitest";
import { auditResume } from "@/server/engines/ats";
import { hasMetric, reviewBullet } from "@/server/engines/bullets";
import { inCountry, isGig, rank, titleFit } from "@/server/engines/job-rank";
import { matchJob, readJob } from "@/server/engines/jd-match";
import { parseResume } from "@/server/engines/resume-parser";
import { analyseSkills } from "@/server/engines/skills-gap";
import { extractSkills, findRole } from "@/server/engines/taxonomy";

/* Resumes written the way people write them, with the answers a careful reader would give. */

const NOW = new Date("2026-06-15T00:00:00Z");
const page = { format: "pdf", pages: 1, columns: 1, tables: false, images: 0, scanned: false } as const;
const read = (text: string) => parseResume(text, page, NOW);
const names = (text: string) => extractSkills(text).map((h) => h.skill.name);

const FRESHER = `ROHAN KUMAR SINGH
Lucknow, Uttar Pradesh | +91 98765 43210 | rohan@example.com | linkedin.com/in/rohan | github.com/rohan

CAREER OBJECTIVE
Final year B.Tech student looking for a data analyst role.

ACADEMIC QUALIFICATION
B.Tech (Computer Science), Dr. A.P.J. Abdul Kalam Technical University, 2022 - 2026, CGPA: 8.1/10
Class XII, CBSE, City Montessori School, 2022, 91.4%

TECHNICAL SKILLS & TOOLS
Languages: Python, SQL, C, Java
Tools: MS Excel, Power BI, Tableau, Git, Jupyter

INTERNSHIP DETAILS
Data Analyst Intern | Zomato, Gurugram                                        Jun 2025 – Aug 2025
• Analysed 1.2 lakh order records in SQL and Excel to find why late deliveries rose in tier 2 cities
• Built a Power BI dashboard used by 14 city managers, replacing a weekly manual report
• Responsible for cleaning of data

ACADEMIC PROJECTS
Customer Churn Prediction (Python, Pandas, Scikit-learn)                                    Jan 2025
• Trained a random forest model on 7,043 telecom customers with 81% recall

CERTIFICATIONS & COURSES
Google Data Analytics Certificate, 2024

DECLARATION
I hereby declare that the above information is true.`;

const NURSE = `Sarah Doyle
Dublin, Ireland
sarah@example.com | +353 87 123 4567 | linkedin.com/in/sarah

CLINICAL EXPERIENCE
Staff Nurse, St James's Hospital, Dublin
03/2021 - Present
• Cared for up to 8 patients a shift on a 28-bed surgical ward
• Trained 6 graduate nurses in medication safety
Senior Healthcare Assistant, Beacon Hospital, Dublin
06/2019 - 02/2021
• Recorded vital signs for 20 patients a day

EDUCATION & TRAINING
BSc Nursing, Trinity College Dublin, 2020

KEY COMPETENCIES
Patient care, wound care, medication administration, BLS, communication, teamwork

PROFESSIONAL REGISTRATION
NMBI registered since 2020`;

describe("headings people really use", () => {
  it("reads an Indian campus resume in full", () => {
    const p = read(FRESHER);
    expect(p.sections.map((s) => s.kind)).toEqual(["summary", "education", "skills", "experience", "projects", "certifications", "other"]);
    expect(p.sections.every((s) => s.standard)).toBe(true);
    expect(p.experience).toMatchObject([{ title: "Data Analyst Intern", org: "Zomato, Gurugram" }]);
    expect(p.experience[0].bullets).toHaveLength(3);
    expect(p.projects[0].title).toBe("Customer Churn Prediction (Python, Pandas, Scikit-learn)");
    expect(p.education[0]).toMatchObject({ school: expect.stringContaining("Technical University") });
    expect(p.certifications).toEqual(["Google Data Analytics Certificate, 2024"]);
    expect(p.years).toBe(0.3);
    const report = auditResume(p, FRESHER, "Data Analyst");
    expect(report.checks.find((c) => c.id === "headings")).toMatchObject({ points: 12 });
    expect(report.issues.some((i) => /declaration/i.test(i.title))).toBe(true);
  });
  it("reads a nurse's resume in full", () => {
    const p = read(NURSE);
    expect(p.sections.map((s) => s.kind)).toEqual(["experience", "education", "skills", "certifications"]);
    expect(p.experience.map((e) => e.title)).toEqual(["Staff Nurse", "Senior Healthcare Assistant"]);
    expect(p.years).toBe(7.1);
    expect(auditResume(p, NURSE, "Registered Nurse").role).toBe("Registered Nurse");
  });
  it("doesn't take a job title or a sub-heading for a section", () => {
    const p = read(`Asha Rao
asha@example.com

WORK EXPERIENCE
Education Consultant
Bright Minds, Pune
Jan 2022 - Present
Key Achievements:
• Signed 40 schools in one year
Training Manager
Uplift, Pune
Jan 2019 - Dec 2021
• Trained 300 teachers

EDUCATION
B.Ed, Pune University, 2018`);
    expect(p.experience.map((e) => e.title)).toEqual(["Education Consultant", "Training Manager"]);
    expect(p.experience.map((e) => e.bullets.length)).toEqual([1, 1]);
  });
  it("doesn't read a degree as a website", () => {
    expect(read("Priya Nair\npriya@example.com\n\nEducation\nB.Com, University of Kerala, 2020").contact.links).toEqual([]);
  });
});

describe("what counts as a result", () => {
  it.each([
    "Cared for up to 8 patients a shift",
    "Trained 6 graduate nurses in medication safety",
    "Cut costs by a third across the warehouse",
    "Won first place among forty teams at the hackathon",
    "Set up CI/CD with GitHub Actions, taking deploys from weekly to daily",
    "Reduced month-end close from 9 days to 5 days",
    "Managed vendor ledgers worth ₹4.5 crore in Tally",
  ])("%s", (line) => expect(hasMetric(line)).toBe(true));
  it.each([
    "Published the notebook on GitHub in 2025",
    "Migrated the app to Java 17 and Spring Boot",
    "Prepared reports in Excel 2016 for managers",
    "Taught Class 10 mathematics at the local school",
    "Worked with the team from 2021 to 2023 on the portal",
  ])("not: %s", (line) => expect(hasMetric(line)).toBe(false));
});

describe("lines and rewrites", () => {
  it("accepts the present tense for a current job", () => {
    for (const line of ["Manage reconciliation of vendor ledgers worth ₹4.5 crore in Tally", "Prepare monthly GST returns for 23 branches", "Set up automated tests that caught 14 bugs before release"])
      expect(reviewBullet(line).problems, line).toEqual([]);
  });
  it("lets a short line with a verb and a number stand", () => {
    expect(reviewBullet("Processed payroll for 340 employees").score).toBe(100);
  });
  it("writes rewrites that read as English", () => {
    expect(reviewBullet("Responsible for cleaning of data").rewrite).toMatch(/^Cleaned data using \[tool or method\], \[result/);
    expect(reviewBullet("Worked as a cashier in a busy store serving customers").rewrite).toMatch(/^As a cashier in a busy store serving customers, \[/);
    expect(reviewBullet("Helped customers with returns at the front desk").rewrite).toMatch(/^Supported customers with returns/);
  });
  it("never turns helping into having done it all", () => {
    expect(reviewBullet("Helped build the college website for the science club").rewrite).toMatch(/^Built \[your part of\] the college website/);
    expect(reviewBullet("Assisted in designing the new intake form for patients").rewrite).toMatch(/^Designed \[your part of\] the new intake form/);
  });
});

describe("skills", () => {
  it("knows one skill can show another", () => {
    const p = read(`Dan Oke\ndan@example.com\n\nExperience\nBackend Developer, Payco\nJan 2021 - Present\n• Designed the ledger in PostgreSQL that settles 40 million a month\n• Built 12 services in Django\n\nSkills\nPostgreSQL, Django, Git`);
    const rows = Object.fromEntries(analyseSkills({ role: "Backend Developer", resume: p, confirmed: [], hoursPerWeek: 6 })!.rows.map((r) => [r.skill, r]));
    expect(rows.SQL).toMatchObject({ state: "proven", via: "PostgreSQL" });
    const match = matchJob(p, readJob("Backend Developer", "Requirements\n• Strong SQL and Python"));
    expect(match.missing).toEqual([]);
    // Software searching for the word still needs to find it.
    expect(auditResume(p, "", "Backend Developer").issues.find((i) => /only implied/i.test(i.title))?.evidence).toContain("SQL");
  });
  it("isn't fooled by everyday words", () => {
    expect(names("Restful sleep matters")).toEqual([]);
    expect(names("Built RESTful services and a REST API")).toEqual(["REST APIs"]);
  });
});

describe("roles", () => {
  it.each([
    ["Staff Nurse", "Registered Nurse"],
    ["Software Engineer in Test", "QA Engineer"],
    ["Marketing Operations Manager", "Digital Marketing Specialist"],
    ["WordPress Developer", "Frontend Developer"],
    ["Graphic Design Intern", "Graphic Designer"],
    ["Site Engineer (Civil)", "Civil Engineer"],
    ["Electrical Design Engineer", "Electrical Engineer"],
    ["Network Administrator", "System Administrator"],
    ["Data Entry Operator", "Administrative Assistant"],
    ["Senior Python Developer", "Backend Developer"],
  ])("%s is a %s", (title, role) => expect(findRole(title)?.name).toBe(role));
  it("needs whole words", () => expect(findRole("Constrainer")).toBeUndefined());
});

describe("seniority", () => {
  it("reads the level from the title, then from the years asked for", () => {
    expect(readJob("Senior Data Analyst", "").level).toBe("senior");
    expect(readJob("Data Analyst Intern", "").level).toBe("entry");
    expect(readJob("Data Analyst", "You have 1+ years of experience").level).toBe("entry");
    expect(readJob("Data Analyst", "6+ years of experience required").level).toBe("senior");
    expect(readJob("Data Analyst", "Come and join us").level).toBeNull();
    expect(readJob("Lead Generation Executive", "").level).toBeNull();
    expect(readJob("Director of Engineering", "").level).toBe("lead");
    expect(["Analyst I", "SDE 2", "Software Development Engineer 3, Risk", "SDE IV - Engineering"].map((t) => readJob(t, "").level)).toEqual(["entry", "mid", "senior", "lead"]);
  });
  it("counts a senior title as asking for experience", () => {
    const p = read(FRESHER);
    expect(matchJob(p, readJob("Senior Data Analyst", "Requirements\n• SQL, Excel and Power BI")).score).toBeLessThan(
      matchJob(p, readJob("Data Analyst", "Requirements\n• SQL, Excel and Power BI")).score - 8,
    );
  });
});

describe("finding the job that was asked for", () => {
  it.each([
    ["Data Analyst II", "Data Analyst", 1],
    ["Business Analyst", "Data Analyst", 0.55],
    ["Account Executive, Data Cloud", "Data Analyst", 0],
    ["React Developer", "React Developer", 1],
    ["Angular Developer", "React Developer", 0.8],
    ["Marine Biologist", "Marine Biologist", 1],
    ["Office Cleaner", "Marine Biologist", 0],
  ])("%s for %s", (title, query, fit) => expect(titleFit(title, query)).toBeCloseTo(fit, 2));
  it("puts the asked-for title at the right level first", () => {
    const now = NOW.getTime();
    const at = { postedAt: NOW, score: 60 };
    const mine = rank({ ...at, title: 1, gap: 0 }, now);
    expect(mine).toBeGreaterThan(rank({ ...at, title: 0.55, gap: 0 }, now));
    expect(mine).toBeGreaterThan(rank({ ...at, title: 1, gap: 2 }, now));
  });
  it("tells AI training gigs from jobs", () => {
    expect(isGig("Frontend Developer - Fully Remote | Upto $85/hr", "")).toBe(true);
    expect(isGig("Frontend Engineer", "Compensation: $85/hour. Review model-generated frontend code for correctness.")).toBe(true);
    expect(isGig("Data Scientist", "You will train and evaluate language models for our search product. Salary 30 lakh.")).toBe(false);
  });
  it("knows a city's country", () => {
    expect(inCountry("Bengaluru-VTP", "India")).toBe(true);
    expect(inCountry("Indianapolis, Indiana", "India")).toBe(false);
    expect(inCountry("Remote - US", "United States")).toBe(true);
    expect(inCountry("Lagos, Nigeria", "nigeria")).toBe(true);
  });
});
