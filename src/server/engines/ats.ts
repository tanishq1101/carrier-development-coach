import type { ParsedResume, SectionKind } from "./resume-parser";
import { reviewBullet, type BulletReview } from "./bullets";
import { findRole, impliedSkills } from "./taxonomy";

/**
 * Scores a resume the way applicant tracking systems and the recruiters behind them read it.
 * Seven checks ask "can software read this?", three ask "does it make the case?".
 */

export type CheckId =
  | "format"
  | "headings"
  | "contact"
  | "dates"
  | "titles"
  | "symbols"
  | "personal"
  | "keywords"
  | "results"
  | "length";

export type AtsCheck = {
  id: CheckId;
  group: "readable" | "persuasive";
  label: string;
  points: number;
  max: number;
  summary: string;
};

export type AtsIssue = {
  check: CheckId;
  severity: "critical" | "high" | "medium";
  title: string;
  /** The line or value that triggered it. */
  evidence: string | null;
  fix: string;
};

export type AtsReport = {
  score: number;
  verdict: "Pass" | "Risk" | "Reject";
  readable: number;
  persuasive: number;
  role: string | null;
  checks: AtsCheck[];
  issues: AtsIssue[];
  passed: string[];
  next: string[];
  keywords: { found: string[]; missing: string[] };
  bullets: BulletReview[];
};

const MAX: Record<CheckId, number> = {
  format: 14, headings: 12, contact: 10, dates: 10, titles: 6, symbols: 4, personal: 6,
  keywords: 18, results: 14, length: 6,
};
const LABEL: Record<CheckId, string> = {
  format: "File and layout",
  headings: "Section headings",
  contact: "Contact details",
  dates: "Dates",
  titles: "Job titles",
  symbols: "Bullet symbols",
  personal: "Personal data",
  keywords: "Role keywords",
  results: "Results in bullets",
  length: "Length",
};
const PERSUASIVE: CheckId[] = ["keywords", "results", "length"];
const SAFE_GLYPHS = new Set(["•", "◦", "▪", "●", "○", "■", "-", "–", "*", "·", "∙", "‣"]);
const PERSONAL: [RegExp, string][] = [
  [/\b(?:date of birth|d\.?o\.?b\.?)\s*[:\-]?\s*\S+/i, "date of birth"],
  [/\bmarital status\b.*$/im, "marital status"],
  [/\b(?:gender|sex)\s*[:\-]\s*\w+/i, "gender"],
  [/\breligion\s*[:\-]\s*\w+/i, "religion"],
  [/\bnationality\s*[:\-]\s*\w+/i, "nationality"],
  [/\b(?:father|mother|husband|spouse)(?:['’]s)? name\b.*$/im, "family members"],
  [/\b(?:aadhaar|aadhar|pan (?:no|number|card)|passport (?:no|number)|social security|ssn)\b/i, "a government ID"],
];

const clip = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function auditResume(resume: ParsedResume, rawText: string, targetRole: string | null): AtsReport {
  const points = { ...MAX };
  const issues: AtsIssue[] = [];
  const passed: string[] = [];
  const summary = {} as Record<CheckId, string>;
  const take = (check: CheckId, n: number) => (points[check] = Math.max(0, points[check] - n));
  const flag = (check: CheckId, cost: number, severity: AtsIssue["severity"], title: string, fix: string, evidence: string | null = null) => {
    take(check, cost);
    issues.push({ check, severity, title, fix, evidence: evidence && clip(evidence) });
  };

  /* File and layout */
  const { layout } = resume;
  if (layout.scanned) {
    flag("format", MAX.format, "critical", "The file is a picture, so software sees a blank page", "Export the resume again from Word or Google Docs as a PDF with selectable text.");
    summary.format = "No readable text";
  } else {
    if (layout.columns > 1)
      flag("format", 8, "critical", "Side-by-side columns", "Move everything into a single column. Many parsers read straight across the page and mix the two columns together.");
    if (layout.tables)
      flag("format", 5, "high", "Text inside a table", "Replace the table with plain lines. Some parsers drop table cells or read them out of order.");
    if (layout.images > 0)
      flag("format", 3, "medium", `${plural(layout.images, "image")} in the file`, "Remove photos, logos and icon graphics. Anything written inside an image is lost.");
    summary.format =
      points.format === MAX.format ? "Single column with selectable text" : "Parts of the layout may be misread";
    if (points.format === MAX.format) passed.push("The file is one column of selectable text.");
  }

  /* Headings */
  const kinds = new Set(resume.sections.map((s) => s.kind));
  const need: [SectionKind, string, number, AtsIssue["severity"]][] = [
    ["experience", "Experience", 5, "critical"],
    ["education", "Education", 4, "high"],
    ["skills", "Skills", 4, "high"],
  ];
  for (const [kind, name, cost, severity] of need) {
    if (kinds.has(kind)) continue;
    // Students often have projects where others have jobs.
    if (kind === "experience" && kinds.has("projects")) {
      flag("headings", 2, "medium", "No Experience section", "Internships, freelance work and volunteering all count. If you have any, add them under a heading called Experience.");
      continue;
    }
    flag("headings", cost, severity, `No ${name} section found`, `Add a line that says "${name}" above that part of the resume.`);
  }
  for (const s of resume.sections.filter((x) => !x.standard)) {
    const plain = { experience: "Experience", skills: "Skills", projects: "Projects", education: "Education", summary: "Summary" }[s.kind as "skills"];
    flag("headings", 2, "high", "A heading software won't recognise", `Rename it to "${plain}".`, s.heading);
  }
  summary.headings =
    points.headings === MAX.headings ? `${plural(resume.sections.length, "standard heading")}` : "Some sections are missing or oddly named";
  if (points.headings === MAX.headings) passed.push("Every main section has a heading parsers know.");

  /* Contact */
  const c = resume.contact;
  if (!c.email) flag("contact", 5, "critical", "No email address", "Put your email on the first or second line, as plain text.");
  if (!c.phone) flag("contact", 3, "high", "No phone number", "Add a phone number with its country code near your email.");
  if (!c.location) flag("contact", 1, "medium", "No city or country", "Add city and country, for example \"Pune, India\". Recruiters filter by location.");
  if (!c.links.some((l) => l.kind === "linkedin"))
    flag("contact", 1, "medium", "No LinkedIn link", "Add the full address, for example linkedin.com/in/your-name.");
  summary.contact = points.contact === MAX.contact ? "Email, phone, location and LinkedIn found" : "Something is missing";
  if (c.email && c.phone) passed.push("Your email and phone number can be read.");

  /* Dates */
  const jobs = resume.experience;
  const dated = [...jobs, ...resume.projects].filter((e) => e.dates);
  const undated = jobs.filter((e) => !e.dates);
  if (undated.length)
    flag("dates", Math.min(6, 3 * undated.length), "high", `${plural(undated.length, "job")} without dates`, "Add a start and end month to every job. Systems use them to calculate your years of experience.", undated[0].title || undated[0].org);
  const jobStyles = new Set(jobs.flatMap((e) => e.dates?.styles ?? []));
  if (jobStyles.size > 1)
    flag("dates", 3, "medium", "Dates are written in different ways", "Pick one format and use it everywhere. \"Jan 2024\" is the safest.", [...new Set(dated.map((e) => e.dates!.raw))].slice(0, 3).join("  /  "));
  else if (jobStyles.has("2024"))
    flag("dates", 2, "medium", "Dates have years but no months", "Add months. \"2023 - 2024\" can be read as anything from one month to two years.", jobs.find((e) => e.dates)?.dates?.raw ?? null);
  const reversed = jobs.find((e) => e.dates?.start != null && e.dates.end != null && e.dates.end < e.dates.start);
  if (reversed) flag("dates", 4, "high", "A job ends before it starts", "Check the two dates on this line.", reversed.dates!.raw);
  summary.dates = !jobs.length ? "No jobs to date" : points.dates === MAX.dates ? "Every job has consistent dates" : "Dates need tidying";
  if (jobs.length && points.dates === MAX.dates) passed.push("Job dates are complete and consistent.");

  /* Titles */
  const untitled = jobs.filter((e) => !e.title || (!findRole(e.title) && !/\b(intern|engineer|manager|analyst|lead|assistant|associate|consultant|officer|director|specialist|executive|head|founder|volunteer|trainee|teacher|designer|developer)\b/i.test(e.title)));
  if (untitled.length)
    flag("titles", Math.min(MAX.titles, 3 * untitled.length), "medium", "A job title that won't match searches", "Use the title the industry uses. If your employer's title was unusual, write the common one and put theirs in brackets.", untitled[0].title || untitled[0].org || null);
  summary.titles = !jobs.length ? "No jobs listed" : untitled.length ? "Some titles are unclear" : "Titles match common searches";
  if (jobs.length && !untitled.length) passed.push("Your job titles are ones recruiters search for.");

  /* Symbols */
  const odd = resume.bulletGlyphs.filter((g) => !SAFE_GLYPHS.has(g) && g !== "o");
  if (odd.length)
    flag("symbols", MAX.symbols, "medium", "Unusual bullet symbols", "Use a plain round bullet or a hyphen. Decorative symbols can turn into question marks.", odd.join("  "));
  summary.symbols = odd.length ? "Decorative symbols found" : "Safe symbols";
  if (!odd.length) passed.push("Bullet symbols are safe.");

  /* Personal data */
  const personal = PERSONAL.filter(([re]) => re.test(rawText)).map(([, name]) => name);
  if (personal.length)
    flag("personal", 3 * personal.length, "high", `Includes ${personal.join(", ")}`, "Remove it. Employers don't need it at this stage, it invites bias, and some discard resumes that carry it.");
  if (resume.sections.some((s) => /declaration/i.test(s.heading)))
    flag("personal", 1, "medium", "The declaration takes up space", "Remove \"I hereby declare\" and the signature line. Employers don't ask for it, and those lines could show one more result.");
  if (kinds.has("references") || /references (?:available )?(?:up)?on request/i.test(rawText))
    flag("personal", 1, "medium", "References take up space", "Remove the references section. Employers ask when they want them.");
  summary.personal = personal.length ? "Remove private details" : "Nothing private included";
  if (!personal.length) passed.push("No private details that invite bias.");

  /* Keywords */
  const role = targetRole ? findRole(targetRole) : undefined;
  const have = new Set(resume.skills.map((s) => s.name));
  const implied = impliedSkills(have);
  let found: string[] = [];
  let missing: string[] = [];
  if (role) {
    const core = role.core.map((k) => [k, 2] as const);
    const useful = role.useful.map((k) => [k, 1] as const);
    const all = [...core, ...useful];
    found = all.filter(([k]) => have.has(k)).map(([k]) => k);
    missing = all.filter(([k]) => !have.has(k)).map(([k]) => k);
    const total = all.reduce((n, [, w]) => n + w, 0);
    const got = all.reduce((n, [k, w]) => n + (have.has(k) ? w : implied.has(k) ? w / 2 : 0), 0);
    // 80% coverage earns full marks: no real person has every keyword.
    points.keywords = Math.round(MAX.keywords * Math.min(1, got / total / 0.8));
    const hinted = missing.filter((k) => implied.has(k));
    if (hinted.length)
      issues.push({
        check: "keywords",
        severity: "high",
        title: `${plural(hinted.length, "skill")} only implied`,
        evidence: hinted.map((k) => `${k} (from ${implied.get(k)})`).join(", "),
        fix: `Write the word itself. A person knows ${implied.get(hinted[0])} means ${hinted[0]}, but a search for "${hinted[0]}" won't find you.`,
      });
    const coreMissing = role.core.filter((k) => !have.has(k) && !implied.has(k));
    if (coreMissing.length)
      issues.push({
        check: "keywords",
        severity: coreMissing.length > role.core.length / 2 ? "critical" : "high",
        title: `${coreMissing.length} of ${role.core.length} core ${role.name} skills aren't mentioned`,
        evidence: coreMissing.join(", "),
        fix: "If you have used any of these, name them in a job or project line as well as in Skills. If you haven't, they belong in your plan, and off your resume.",
      });
    const unproven = resume.skills.filter((s) => s.listed && !s.proof.length && [...role.core, ...role.useful].includes(s.name));
    if (unproven.length >= 2) {
      take("keywords", 2);
      issues.push({
        check: "keywords",
        severity: "medium",
        title: `${unproven.length} key skills are listed but never shown in use`,
        evidence: unproven.map((s) => s.name).join(", "),
        fix: "Mention each one inside a job or project line that says what you did with it.",
      });
    }
    summary.keywords = `${found.length} of ${all.length} ${role.name} skills found`;
    if (role.core.every((k) => have.has(k))) passed.push(`Every core ${role.name} skill is mentioned.`);
  } else {
    points.keywords = Math.round(MAX.keywords * Math.min(1, have.size / 14));
    found = [...have];
    summary.keywords = targetRole ? `${plural(have.size, "skill")} found. No keyword list for this role yet` : `${plural(have.size, "skill")} found. Set a target role for a real check`;
    if (have.size < 8)
      issues.push({ check: "keywords", severity: "high", title: `Only ${plural(have.size, "recognisable skill")}`, evidence: null, fix: "Name the tools, methods and technologies you used, spelled the way job ads spell them." });
  }

  /* Results */
  const reviews = [
    ...jobs.flatMap((e) => e.bullets.map((b) => reviewBullet(b, e.org || e.title, Boolean(e.dates && !e.dates.current && e.dates.start !== null)))),
    ...resume.projects.flatMap((e) => e.bullets.map((b) => reviewBullet(b, e.title || e.org))),
  ];
  if (!reviews.length) {
    points.results = 0;
    issues.push({ check: "results", severity: "critical", title: "No bullet points under your jobs or projects", evidence: null, fix: "Under each one add two to five lines. Start each with a verb and end it with what changed." });
    summary.results = "No bullets found";
  } else {
    const average = reviews.reduce((n, r) => n + r.score, 0) / reviews.length;
    points.results = Math.round(MAX.results * Math.min(1, average / 85));
    const flat = reviews.filter((r) => r.problems.some((p) => p.startsWith("No number")));
    const weak = reviews.filter((r) => r.problems.some((p) => p.startsWith("Opens with")));
    if (flat.length / reviews.length > 0.5)
      issues.push({ check: "results", severity: "high", title: `${flat.length} of ${reviews.length} bullets have no number`, evidence: flat[0].text, fix: "Add a size, count, time or percentage to at least half of them. An honest estimate is fine if you can explain it in an interview." });
    if (weak.length)
      issues.push({ check: "results", severity: weak.length > 2 ? "high" : "medium", title: `${plural(weak.length, "bullet")} ${weak.length === 1 ? "opens" : "open"} with a duty`, evidence: weak[0].text, fix: "Start with what you did: built, led, reduced, launched." });
    summary.results = `${reviews.length - flat.length} of ${plural(reviews.length, "bullet")} show a number`;
    if (flat.length / reviews.length <= 0.5) passed.push("At least half of your bullets show a measurable result.");
    if (!weak.length) passed.push("Bullets open with actions.");
  }

  /* Length */
  const limit = resume.years >= 10 ? 3 : resume.years >= 3 ? 2 : 1;
  if (layout.pages > limit)
    flag("length", layout.pages - limit > 1 ? 6 : 3, "medium", `${layout.pages} pages for ${resume.years < 1 ? "under a year" : `${resume.years} years`} of experience`, `Cut to ${plural(limit, "page")}. Remove the oldest or least relevant lines first.`);
  if (resume.words < 180) flag("length", 4, "high", `Add detail, it’s only ${resume.words} words`, "There isn't enough here for a search to match. Add projects, coursework or volunteering with two to four lines each.");
  summary.length = `${plural(layout.pages, "page")}, ${resume.words} words`;
  if (points.length === MAX.length) passed.push("The length suits your experience.");

  const ids = Object.keys(MAX) as CheckId[];
  const checks: AtsCheck[] = ids.map((id) => ({
    id,
    group: PERSUASIVE.includes(id) ? "persuasive" : "readable",
    label: LABEL[id],
    points: Math.min(points[id], MAX[id]),
    max: MAX[id],
    summary: summary[id],
  }));
  const share = (group: AtsCheck["group"]) => {
    const g = checks.filter((k) => k.group === group);
    return Math.round((100 * g.reduce((n, k) => n + k.points, 0)) / g.reduce((n, k) => n + k.max, 0));
  };
  // Nothing else can be judged until the file has text in it.
  if (layout.scanned) issues.splice(0, issues.length, ...issues.filter((i) => i.severity === "critical" && i.check === "format"));
  const total = layout.scanned ? 0 : checks.reduce((n, k) => n + k.points, 0);
  const order = { critical: 0, high: 1, medium: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity] || MAX[b.check] - points[b.check] - (MAX[a.check] - points[a.check]));

  return {
    score: total,
    verdict: total >= 80 && !issues.some((i) => i.severity === "critical") ? "Pass" : total >= 55 ? "Risk" : "Reject",
    readable: layout.scanned ? 0 : share("readable"),
    persuasive: layout.scanned ? 0 : share("persuasive"),
    role: role?.name ?? null,
    checks,
    issues,
    passed,
    next: issues.slice(0, 3).map((i) => i.fix),
    keywords: { found, missing },
    bullets: [...reviews].sort((a, b) => a.score - b.score),
  };
}
