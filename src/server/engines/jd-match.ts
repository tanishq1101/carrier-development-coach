import type { ParsedResume } from "./resume-parser";
import { extractSkills, findRole, findSkill, impliedSkills, type Skill } from "./taxonomy";
import { words } from "./text";

/** Reads a job ad, works out what it really asks for, and compares it with a resume. */

export type Requirement = { skill: string; soft: boolean; must: boolean; mentions: number };

export type Level = "entry" | "mid" | "senior" | "lead";

export type JobNeeds = {
  title: string;
  requirements: Requirement[];
  years: number | null;
  /** Read from the title, or from the years asked for. Missing on jobs saved before this was read. */
  level?: Level | null;
  degree: boolean;
  /** Words the ad repeats, used to judge how closely the resume speaks its language. */
  language: string[];
};

export type MatchDimension = {
  id: "hard" | "experience" | "domain" | "soft" | "language";
  label: string;
  score: number;
  weight: number;
  note: string;
};

export type MatchReport = {
  score: number;
  verdict: "Strong" | "Worth applying" | "Stretch" | "Long shot";
  dimensions: MatchDimension[];
  matched: { skill: string; must: boolean; proof: string | null }[];
  missing: { skill: string; must: boolean; where: string }[];
  strengths: string[];
  concerns: string[];
  edits: string[];
};

const NICE_HEAD = /^(?:.{0,30}\b)?(?:nice[- ]to[- ]haves?|preferred|bonus|good to have|pluses|desirable|optional|extra credit)\b.{0,40}$/i;
const MUST_HEAD = /^(?:.{0,30}\b)?(?:requirements?|required|must[- ]haves?|qualifications?|what (?:you(?:'|’)ll|you) (?:need|bring)|who you are|skills|what we(?:'|’)re looking for|about you|minimum|basic)\b.{0,40}$/i;
const OTHER_HEAD = /^(?:benefits|perks|what we offer|about (?:us|the company)|why join|compensation|salary|how to apply|equal opportunity)\b.{0,40}$/i;
const NICE_LINE = /\b(?:nice to have|preferred|a plus|bonus|ideally|good to have|desirable|advantage(?:ous)?)\b/i;

/** Years a level usually stands for, for ads that name a level and no number. */
const LEVEL_YEARS: Record<Level, number> = { entry: 0, mid: 2, senior: 5, lead: 8 };

export function jobLevel(title: string, years: number | null): Level | null {
  if (/\b(?:intern|internship|trainee|graduate|junior|jr\.?|fresher|apprentice|entry[- ]level)\b/i.test(title)) return "entry";
  if (/\b(?:head of|director|vp|vice president|principal|chief|staff (?:software|engineer|data|product)|lead(?!\s+gen))\b/i.test(title)) return "lead";
  if (/\b(?:senior|sr\.?)\b/i.test(title)) return "senior";
  // "SDE 3", "Engineer II" and "Analyst I" carry their level as a number.
  const grade = title.match(/\b(?:sde|engineer|developer|analyst|designer|scientist|accountant|specialist)\s*-?\s*(iv|v|i{1,3}|[1-5])\b/i)?.[1].toLowerCase();
  if (grade) return grade === "i" || grade === "1" ? "entry" : grade === "ii" || grade === "2" ? "mid" : grade === "iii" || grade === "3" ? "senior" : "lead";
  if (years === null) return null;
  return years <= 1 ? "entry" : years < 5 ? "mid" : years < 9 ? "senior" : "lead";
}

const STOP = new Set(
  "the and for with you your our are will this that have has from they them their who what when where how not but can all any its into out about over more than then also such been being were was his her she him just only very via per etc may must should would could while within across through other each both some most able well good great new use using used work working works job role roles team teams company experience years year strong ability including join looking help make part based skills knowledge required preferred plus offer apply please environment opportunity world best time full day people".split(
    " ",
  ),
);

export function readJob(title: string, description: string): JobNeeds {
  const found = new Map<string, Requirement>();
  let mode: "must" | "nice" | "other" | "body" = "body";
  for (const raw of description.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.length < 70 && !/^[•*-]/.test(line)) {
      if (NICE_HEAD.test(line)) mode = "nice";
      else if (OTHER_HEAD.test(line)) mode = "other";
      else if (MUST_HEAD.test(line)) mode = "must";
    }
    if (mode === "other") continue;
    for (const { skill, count } of extractSkills(line)) {
      const must = mode !== "nice" && !NICE_LINE.test(line);
      const prev = found.get(skill.name);
      if (prev) {
        prev.mentions += count;
        prev.must ||= must;
      } else found.set(skill.name, { skill: skill.name, soft: skill.category === "Soft skills", must, mentions: count });
    }
  }
  for (const { skill } of extractSkills(title)) {
    const prev = found.get(skill.name);
    if (prev) Object.assign(prev, { must: true, mentions: prev.mentions + 2 });
    else found.set(skill.name, { skill: skill.name, soft: skill.category === "Soft skills", must: true, mentions: 2 });
  }
  // Only lines about experience count: "a company with 20 years of history" isn't a requirement.
  const years = description
    .split(/\n|(?<=\.)\s/)
    .filter((l) => /\b(?:experience|experienced|exp|expertise|background|erfahrung)\b/i.test(l))
    .flatMap((l) => [...l.matchAll(/(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?\+?\s*(?:years?|yrs?)\b(?! old| of age)/gi)])
    .map((m) => Number(m[1]))
    .filter((n) => n > 0 && n <= 15);
  const counts = new Map<string, number>();
  for (const w of words(description)) if (w.length > 3 && !STOP.has(w)) counts.set(w, (counts.get(w) ?? 0) + 1);
  // The first figure is nearly always the overall requirement; later ones are per tool.
  const asked = years[0] ?? null;
  return {
    title,
    requirements: [...found.values()].sort((a, b) => Number(b.must) - Number(a.must) || b.mentions - a.mentions),
    years: asked,
    level: jobLevel(title, asked),
    degree: /\b(?:bachelor|master|degree|b\.?tech|b\.?e\.?\b|phd)/i.test(description),
    language: [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([w]) => w),
  };
}

const list = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

function whereToPut(skill: Skill, resume: ParsedResume): string {
  const sibling = resume.skills.find((s) => s.proof.length && findSkill(s.name)?.category === skill.category);
  if (sibling) {
    const entry = [...resume.experience, ...resume.projects].find((e) => e.bullets.includes(sibling.proof[0]));
    const at = entry ? entry.org || entry.title : null;
    return at ? `If you used it at ${at}, add it to the line about ${sibling.name}` : `Next to ${sibling.name}, if you used them together`;
  }
  if (skill.category === "Soft skills") return "Show it in a bullet: who was involved and what came of it";
  return "In a project line and in Skills, once you've used it";
}

export function matchJob(resume: ParsedResume, needs: JobNeeds, confirmed: string[] = []): MatchReport {
  const own = new Map(resume.skills.map((s) => [s.name, s]));
  const extra = new Set(confirmed);
  const implied = impliedSkills([...own.values()].sort((a, b) => Number(Boolean(b.proof.length)) - Number(Boolean(a.proof.length))).map((s) => s.name));
  const has = (name: string) => own.has(name) || extra.has(name) || implied.has(name);
  const proofOf = (name: string) => own.get(name)?.proof[0] ?? own.get(implied.get(name) ?? "")?.proof[0] ?? null;
  const strength = (name: string) => (own.get(name)?.proof.length ? 1 : proofOf(name) ? 0.9 : has(name) ? 0.7 : 0);

  const cover = (reqs: Requirement[], fallback: number) => {
    if (!reqs.length) return fallback;
    const weight = (r: Requirement) => (r.must ? 3 : 1) * Math.min(1.5, 0.8 + 0.2 * r.mentions);
    return Math.round((100 * reqs.reduce((n, r) => n + weight(r) * strength(r.skill), 0)) / reqs.reduce((n, r) => n + weight(r), 0));
  };
  const hardReqs = needs.requirements.filter((r) => !r.soft);
  const softReqs = needs.requirements.filter((r) => r.soft);
  const hard = cover(hardReqs, 30);
  const soft = cover(softReqs, resume.skills.some((s) => findSkill(s.name)?.category === "Soft skills" && s.proof.length) ? 80 : 60);

  const years = resume.years;
  const level = needs.level ?? jobLevel(needs.title, needs.years);
  const expected = needs.years ?? (level ? LEVEL_YEARS[level] : null);
  // Someone with six years behind them is unlikely to be picked for, or want, an internship.
  const below = level === "entry" && years >= 4;
  const experience = below ? 55 : expected === null ? 65 : Math.round(100 * Math.min(1, (years + 0.25) / Math.max(expected, 0.25)));
  const yearsNote = below
    ? `An entry-level job, and you show ${years} years`
    : needs.years
      ? `Asks for ${needs.years}+ years, you show ${years}`
      : level === "entry"
        ? "Open to people starting out"
        : expected
          ? `The title suggests about ${expected}+ years, you show ${years}`
          : "No number of years stated";

  const wanted = findRole(needs.title);
  const held = resume.experience.map((e) => findRole(e.title)).filter(Boolean);
  const titleWords = new Set(words(needs.title).filter((w) => w.length > 3 && !STOP.has(w)));
  const sameWords = resume.experience.some((e) => words(e.title).filter((w) => titleWords.has(w)).length >= 2);
  const domain = !wanted ? (sameWords ? 75 : 35) : held.some((r) => r === wanted) ? 100 : held.some((r) => r?.family === wanted.family) ? 75 : resume.projects.length ? 45 : 25;

  const vocabulary = new Set(
    words([resume.summary ?? "", ...[...resume.experience, ...resume.projects].flatMap((e) => [e.title, e.org, ...e.bullets]), ...resume.skills.map((s) => s.name)].join(" ")),
  );
  const shared = needs.language.filter((w) => vocabulary.has(w));
  const language = needs.language.length ? Math.min(100, Math.round((100 * shared.length) / needs.language.length / 0.5)) : 50;

  const dimensions: MatchDimension[] = [
    { id: "hard", label: "Hard skills", score: hard, weight: 45, note: hardReqs.length ? `${hardReqs.filter((r) => has(r.skill)).length} of ${hardReqs.length} named skills` : "The ad names no specific tools" },
    { id: "experience", label: "Experience", score: experience, weight: 20, note: yearsNote },
    { id: "domain", label: "Background", score: domain, weight: 15, note: !wanted ? "Unfamiliar job title" : held.includes(wanted) ? "You have held this role" : held.some((r) => r?.family === wanted.family) ? "You have held a related role" : "No earlier job in this field" },
    { id: "soft", label: "Soft skills", score: soft, weight: 8, note: softReqs.length ? `${softReqs.filter((r) => has(r.skill)).length} of ${softReqs.length} shown` : "None named" },
    { id: "language", label: "Wording", score: language, weight: 12, note: `${shared.length} of ${needs.language.length} repeated terms appear in your resume` },
  ];
  const mustMissing = hardReqs.filter((r) => r.must && !has(r.skill));
  let score = Math.round(dimensions.reduce((n, d) => n + d.score * d.weight, 0) / 100);
  // Meeting the soft criteria can't make up for lacking most of what the job is.
  const musts = hardReqs.filter((r) => r.must);
  if (musts.length >= 3 && mustMissing.length / musts.length > 0.6) score = Math.min(score, 45);

  // An unknown job title with next to no named skills is too little to call a good match.
  if (!wanted && hardReqs.length < 3) score = Math.min(score, 45);

  const missing = [...hardReqs, ...softReqs]
    .filter((r) => !has(r.skill))
    .map((r) => ({ skill: r.skill, must: r.must, where: whereToPut(findSkill(r.skill)!, resume) }));
  const matched = needs.requirements
    .filter((r) => has(r.skill))
    .map((r) => ({ skill: r.skill, must: r.must, proof: proofOf(r.skill) }));

  const strengths: string[] = [];
  const proven = matched.filter((m) => m.proof && m.must).map((m) => m.skill);
  if (proven.length) strengths.push(`You show ${list(proven.slice(0, 4))} in use, and the ad asks for ${proven.length === 1 ? "it" : "them"}.`);
  if (needs.years && years >= needs.years) strengths.push(`Your ${years} years meet the ${needs.years} they ask for.`);
  if (wanted && held.includes(wanted)) strengths.push(`You have already worked as a ${wanted.name}.`);

  const concerns: string[] = [];
  if (mustMissing.length) concerns.push(`${list(mustMissing.slice(0, 4).map((r) => r.skill))} ${mustMissing.length === 1 ? "is" : "are"} asked for and ${mustMissing.length === 1 ? "isn't" : "aren't"} on your resume.`);
  if (needs.years && years + 0.25 < needs.years) concerns.push(`They ask for ${needs.years} years. Your dates add up to ${years}.`);
  if (!needs.years && expected && years + 1 < expected) concerns.push(`The title reads as a ${level} job, which usually means ${expected} years or more. Your dates add up to ${years}.`);
  if (needs.degree && !resume.education.some((e) => e.degree)) concerns.push("They mention a degree and your resume doesn't show one.");
  const claimed = matched.filter((m) => m.must && !m.proof).map((m) => m.skill);
  if (claimed.length) concerns.push(`${list(claimed.slice(0, 4))} ${claimed.length === 1 ? "is" : "are"} listed but no line shows you using ${claimed.length === 1 ? "it" : "them"}.`);

  const edits: string[] = [];
  if (claimed.length) edits.push(`Add a line that shows ${list(claimed.slice(0, 2))} in use.`);
  if (proven.length) edits.push(`Move your ${proven[0]} work to the top of its job. It is the closest match to this ad.`);
  if (resume.summary === null || (wanted && !resume.summary.toLowerCase().includes(wanted.name.toLowerCase())))
    edits.push(`Open with a two-line summary that says ${wanted ? `"${wanted.name}"` : `"${needs.title}"`} and your best result.`);
  const wordsToAdd = needs.language.filter((w) => !vocabulary.has(w) && w.length > 4).slice(0, 3);
  if (edits.length < 3 && wordsToAdd.length) edits.push(`The ad repeats ${list(wordsToAdd.map((w) => `"${w}"`))}. Use those words where they are true of your work.`);

  return {
    score,
    verdict: score >= 75 ? "Strong" : score >= 58 ? "Worth applying" : score >= 40 ? "Stretch" : "Long shot",
    dimensions,
    matched,
    missing,
    strengths,
    concerns,
    edits: edits.slice(0, 3),
  };
}
