import { joinWrapped, trimEnds } from "./text";
import { extractSkills, findRole } from "./taxonomy";

/**
 * Turns resume text into structured data. No I/O and no clock: pass `now` in,
 * so the same file always gives the same answer.
 */

export type SectionKind =
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications"
  | "achievements"
  | "languages"
  | "interests"
  | "volunteering"
  | "publications"
  | "references";

export type Layout = {
  format: "pdf" | "docx" | "text";
  pages: number;
  /** Text runs sit in two or more side-by-side blocks. */
  columns: number;
  tables: boolean;
  images: number;
  /** A PDF with pages but next to no text. */
  scanned: boolean;
};

export type DateStyle = "Jan 2024" | "January 2024" | "01/2024" | "2024-01" | "2024";

export type DateRange = {
  raw: string;
  /** Months since year 0, so ranges can be compared and merged. */
  start: number | null;
  end: number | null;
  current: boolean;
  styles: DateStyle[];
};

export type Entry = {
  title: string;
  org: string;
  dates: DateRange | null;
  bullets: string[];
};

export type Education = { degree: string; school: string; year: number | null; line: string };

export type ResumeSkill = {
  name: string;
  /** Appears in the skills section. */
  listed: boolean;
  /** Appears in a job, project or achievement, with the line that shows it. */
  proof: string[];
  count: number;
};

export type ParsedResume = {
  contact: {
    name: string | null;
    email: string | null;
    phone: string | null;
    location: string | null;
    links: { kind: "linkedin" | "github" | "website"; url: string }[];
  };
  summary: string | null;
  sections: { kind: SectionKind; heading: string; standard: boolean }[];
  experience: Entry[];
  projects: Entry[];
  education: Education[];
  certifications: string[];
  achievements: string[];
  skills: ResumeSkill[];
  years: number;
  words: number;
  bulletGlyphs: string[];
  layout: Layout;
};

const HEADINGS: Record<SectionKind, string[]> = {
  summary: ["summary", "professional summary", "career summary", "executive summary", "profile", "professional profile", "objective", "career objective", "about", "about me"],
  experience: ["experience", "work experience", "professional experience", "employment", "employment history", "work history", "career history", "relevant experience", "internships", "internship", "internship experience", "internships and experience"],
  education: ["education", "academic background", "academics", "academic qualifications", "educational qualifications", "qualifications", "education and training", "academic details"],
  skills: ["skills", "technical skills", "key skills", "core skills", "core competencies", "skills and tools", "technologies", "technical proficiency", "tools and technologies", "skills summary", "areas of expertise", "expertise"],
  projects: ["projects", "personal projects", "academic projects", "key projects", "selected projects", "project experience", "side projects"],
  certifications: ["certifications", "certificates", "licenses and certifications", "certifications and courses", "courses", "training", "certifications and training"],
  achievements: ["achievements", "awards", "honors", "honours", "awards and achievements", "achievements and awards", "accomplishments", "honors and awards"],
  languages: ["languages"],
  interests: ["interests", "hobbies", "hobbies and interests", "extracurricular activities", "extracurriculars", "activities"],
  volunteering: ["volunteering", "volunteer experience", "volunteer work", "leadership", "positions of responsibility", "leadership experience", "community involvement"],
  publications: ["publications", "research", "research experience", "papers"],
  references: ["references", "referees"],
};

/** Headings people write for personality that parsers don't recognise. */
const CREATIVE: Record<string, SectionKind> = {
  "my journey": "experience",
  "career journey": "experience",
  "where i've worked": "experience",
  "where ive worked": "experience",
  "where i've been": "experience",
  "what i've done": "experience",
  "what i do": "experience",
  "my story": "summary",
  "who i am": "summary",
  "hello": "summary",
  "my toolbox": "skills",
  toolbox: "skills",
  toolkit: "skills",
  "my toolkit": "skills",
  "what i know": "skills",
  "what i bring": "skills",
  superpowers: "skills",
  "things i've built": "projects",
  "things i built": "projects",
  "cool stuff": "projects",
  "where i studied": "education",
  "what i learned": "education",
};

const headingIndex = new Map(
  (Object.entries(HEADINGS) as [SectionKind, string[]][]).flatMap(([kind, names]) =>
    names.map((n) => [n, kind] as const),
  ),
);

function asHeading(line: string): { kind: SectionKind; standard: boolean } | null {
  if (line.length > 45) return null;
  const key = line
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!key) return null;
  // "S K I L L S" is letter-spaced by some templates.
  const tight = /^(?:[a-z] ){3,}[a-z]$/.test(key) ? key.replace(/ /g, "") : key;
  const known = headingIndex.get(tight);
  if (known) return { kind: known, standard: true };
  const creative = CREATIVE[tight];
  return creative ? { kind: creative, standard: false } : null;
}

/* ── Dates ────────────────────────────────────────────────────────── */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const YEAR = "(?:19[6-9]\\d|20[0-4]\\d)";
const POINT = `(?:${MONTH}\\.?,?\\s*'?(?:${YEAR}|\\d{2})\\b|(?:0?[1-9]|1[0-2])\\s?[/.]\\s?${YEAR}|${YEAR}-(?:0[1-9]|1[0-2])|${YEAR})`;
const NOW = "(?:present|current(?:ly)?|now|ongoing|till date|to date|today)";
const RANGE_RE = new RegExp(`(${POINT})\\s*(?:-|–|—|‒|to|until|till)\\s*(${POINT}|${NOW})`, "i");
const SINGLE_RE = new RegExp(`\\b(${POINT})`, "i");

function parsePoint(raw: string): { at: number; style: DateStyle } | null {
  const s = raw.trim().toLowerCase();
  let m = s.match(new RegExp(`^(${MONTH})\\.?,?\\s*'?(\\d{4}|\\d{2})$`));
  if (m) {
    const month = MONTHS.indexOf(m[1].slice(0, 3));
    const year = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
    const long = m[1].length > 4 || m[1] === "june" || m[1] === "july";
    return { at: year * 12 + month, style: long ? "January 2024" : "Jan 2024" };
  }
  m = s.match(/^(\d{1,2})\s?[/.]\s?(\d{4})$/);
  if (m) return { at: Number(m[2]) * 12 + Number(m[1]) - 1, style: "01/2024" };
  m = s.match(/^(\d{4})-(\d{2})$/);
  if (m) return { at: Number(m[1]) * 12 + Number(m[2]) - 1, style: "2024-01" };
  m = s.match(/^(\d{4})$/);
  // A bare year counts from its middle, so "2020 - 2021" reads as about one year, not two.
  if (m) return { at: Number(m[1]) * 12 + 6, style: "2024" };
  return null;
}

export function findDates(line: string, now: Date): DateRange | null {
  const nowAt = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const range = line.match(RANGE_RE);
  if (range) {
    const start = parsePoint(range[1]);
    const current = new RegExp(`^${NOW}$`, "i").test(range[2].trim());
    const end = current ? { at: nowAt, style: null } : parsePoint(range[2]);
    return {
      raw: range[0].trim(),
      start: start?.at ?? null,
      end: end?.at ?? null,
      current,
      styles: [start?.style, end?.style].filter((x): x is DateStyle => Boolean(x)),
    };
  }
  const single = line.match(SINGLE_RE);
  if (single) {
    const p = parsePoint(single[1]);
    if (p) return { raw: single[1].trim(), start: null, end: p.at, current: false, styles: [p.style] };
  }
  return null;
}

/* ── Lines and bullets ────────────────────────────────────────────── */

const BULLET_RE = /^\s*([•◦▪▫■□●○◆◇►▶➤➢➔→✓✔★✦❖‣⁃∙·*o–—-])\s+(?=\S)/;
const NUMBERED_RE = /^\s*\d{1,2}[.)]\s+(?=\S)/;

type Line = { text: string; bullet: boolean; glyph?: string };

function toLines(raw: string): Line[] {
  return raw
    .replace(/\r/g, "")
    .replace(/[\u200b\ufeff]/g, "")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((l) => {
      const m = l.match(BULLET_RE);
      if (m) return { text: l.slice(m[0].length).trim(), bullet: true, glyph: m[1] };
      const n = l.match(NUMBERED_RE);
      if (n) return { text: l.slice(n[0].length).trim(), bullet: true };
      return { text: l.trim(), bullet: false };
    })
    .filter((l) => l.text);
}

const TITLE_WORDS =
  /\b(engineer|developer|manager|analyst|intern|consultant|designer|architect|lead|director|specialist|associate|executive|officer|coordinator|administrator|assistant|scientist|researcher|teacher|tutor|trainer|accountant|auditor|writer|editor|marketer|recruiter|founder|co-founder|head|president|representative|technician|programmer|tester|owner|supervisor|fellow|freelancer?|volunteer|advisor|strategist|trainee|apprentice|sde|cto|ceo|member)\b/i;

function splitHeader(text: string): string[] {
  return text
    .split(/\s*\|\s*|\s+[–—-]\s+|\t+|\s{3,}|\s+@\s+|\s+at\s+(?=[A-Z])|\s*[•·]\s*/)
    .map((s) => s.replace(/^[,\s()]+|[,\s(]+$/g, "").trim())
    .filter(Boolean);
}

function readHeader(lines: string[]): { title: string; org: string } {
  let parts = lines.flatMap(splitHeader);
  // "Software Engineer, Acme Ltd" keeps its comma until nothing else separates the two.
  if (parts.length === 1 && parts[0].includes(",")) parts = parts[0].split(/,\s*/).filter(Boolean);
  const titleAt = parts.findIndex((p) => TITLE_WORDS.test(p) || Boolean(findRole(p)));
  const title = titleAt >= 0 ? parts[titleAt] : (parts[0] ?? "");
  const org = parts.find((p, i) => i !== (titleAt >= 0 ? titleAt : 0)) ?? "";
  return { title, org };
}

function readEntries(lines: Line[], now: Date): Entry[] {
  const entries: Entry[] = [];
  let header: string[] = [];
  let dates: DateRange | null = null;
  let current: Entry | null = null;

  const open = () => {
    if (!header.length && !dates) return;
    current = { ...readHeader(header), dates, bullets: [] };
    entries.push(current);
    header = [];
    dates = null;
  };
  const hasRange = (l: Line) => !l.bullet && l.text.length < 140 && findDates(l.text, now) !== null;
  // Is this plain line the start of the next entry, judging by a date in the lines just below it?
  const startsEntry = (i: number) => {
    for (let j = i; j < Math.min(i + 3, lines.length) && !lines[j].bullet; j++) if (hasRange(lines[j])) return true;
    return false;
  };

  lines.forEach((line, i) => {
    if (line.bullet) {
      if (header.length || dates) open();
      if (!current) {
        current = { title: "", org: "", dates: null, bullets: [] };
        entries.push(current);
      }
      current.bullets.push(line.text);
      return;
    }
    const last = current?.bullets.at(-1);
    const wrapped = current && last !== undefined && !header.length && (/^[a-z(,&%]/.test(line.text) || !startsEntry(i));
    // A short capitalised line with bullets just below is a header without dates, if the last bullet
    // had finished or the line reads like a job title.
    const undatedHeader =
      last !== undefined &&
      /^[A-Z0-9]/.test(line.text) &&
      line.text.length < 80 &&
      (/[.!)]$/.test(last) || TITLE_WORDS.test(line.text)) &&
      (lines[i + 1]?.bullet || lines[i + 2]?.bullet);
    if (wrapped && !undatedHeader && current) {
      current.bullets[current.bullets.length - 1] = joinWrapped(last, line.text);
      return;
    }
    const found = hasRange(line) ? findDates(line.text, now) : null;
    if (found) {
      if (dates) open(); // two dated headers in a row: the first had no bullets
      dates = found;
      const rest = line.text.replace(found.raw, "").replace(/\(\s*\)/g, "").trim();
      if (rest.replace(/[^a-z]/gi, "").length > 1) header.push(rest);
      return;
    }
    // Paragraph-style descriptions without bullet characters.
    if ((dates || current) && line.text.length > 70) {
      if (header.length || dates) open();
      current!.bullets.push(line.text);
      return;
    }
    header.push(line.text);
  });
  if (header.length || dates) open();
  return entries.filter((e) => e.title || e.org || e.bullets.length);
}

/* ── Sections ─────────────────────────────────────────────────────── */

const DEGREE_RE =
  /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b\.?|m\.?\s?e\b\.?|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|m\.?\s?com|b\.?\s?a\b\.?|m\.?\s?a\b\.?|bba|mba|bca|mca|ph\.?\s?d|bachelor[’']?s?|master[’']?s?|doctorate|diploma|associate degree|higher secondary|class xii|class x|10th|12th|high school|intermediate|b\.?\s?des|llb|mbbs)\b/i;
const SCHOOL_RE = /\b(university|college|institute|school|academy|polytechnic|iit|nit|iiit|vidyalaya|vidyapeeth)\b/i;

function readEducation(lines: Line[], now: Date): Education[] {
  const out: Education[] = [];
  for (const { text } of lines) {
    const degree = text.match(DEGREE_RE);
    const school = SCHOOL_RE.test(text);
    const end = findDates(text, now)?.end;
    const year = end ? Math.floor(end / 12) : null;
    const prev = out.at(-1);
    const plain = trimEnds(text.replace(findDates(text, now)?.raw ?? "", ""));
    if (degree) {
      // "B.Tech in Computer Science, Delhi Technological University" is both on one line.
      const parts = school ? plain.split(/\s*(?:,|\||;|\s[–—-]\s|\sfrom\s|\sat\s)\s*/) : [];
      const from = parts.findIndex((p) => SCHOOL_RE.test(p));
      const [name, place] = from > 0 ? [parts.slice(0, from).join(", "), parts.slice(from).join(", ")] : [plain, school ? plain : ""];
      if (prev && !prev.degree && !place) Object.assign(prev, { degree: name, year: prev.year ?? year });
      else out.push({ degree: name, school: place === name ? "" : place, year, line: text });
    } else if (school) {
      if (prev && !prev.school) Object.assign(prev, { school: plain, year: prev.year ?? year });
      else out.push({ degree: "", school: plain, year, line: text });
    } else if (prev && !prev.year && year) prev.year = year;
  }
  return out;
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+|\b)\(?\d[\d\s().-]{7,17}\d\b/;
const LINK_RE = /(?:https?:\/\/)?(?:www\.)?((?:[a-z0-9-]+\.)+[a-z]{2,})(\/[^\s|,)]*)?/gi;

function readContact(raw: string, lines: Line[]): ParsedResume["contact"] {
  const top = lines.slice(0, 12).map((l) => l.text);
  const email = raw.match(EMAIL_RE)?.[0] ?? null;
  const phoneSource = top.map((l) => l.replace(EMAIL_RE, "").replace(LINK_RE, "")).find((l) => {
    const digits = l.match(PHONE_RE)?.[0].replace(/\D/g, "").length ?? 0;
    return digits >= 9 && digits <= 15;
  });
  const links: ParsedResume["contact"]["links"] = [];
  for (const m of raw.replace(new RegExp(EMAIL_RE, "gi"), " ").matchAll(LINK_RE)) {
    const host = m[1].toLowerCase();
    const kind = host.endsWith("linkedin.com") ? "linkedin" : host.endsWith("github.com") ? "github" : "website";
    // "Node.js" and "Next.js" look like host names, so a bare website needs a scheme, a path or a common ending.
    if (kind === "website" && !/^https?:/i.test(m[0]) && !/\.(com|dev|io|me|in|org|net|app|design|co)$/.test(host)) continue;
    if (kind !== "website" && !m[2]) continue;
    if (/\.(js|net)$/.test(host) && !/^https?:/i.test(m[0])) continue;
    const url = m[0].startsWith("http") ? m[0] : `https://${m[0]}`;
    if (!links.some((l) => l.url === url || (l.kind === kind && kind !== "website"))) links.push({ kind, url: url.replace(/[.;]$/, "") });
  }
  const name =
    top.slice(0, 4).find((l) => {
      const words = l.split(/\s+/);
      return (
        words.length >= 2 && words.length <= 5 && !/[\d@/|:]/.test(l) && !asHeading(l) && !TITLE_WORDS.test(l) && /^[\p{L}.'’ -]+$/u.test(l)
      );
    }) ?? null;
  const place = top
    .flatMap((l) => l.split(/\s*[|•·]\s*|\s{3,}/))
    .map((s) => s.trim())
    .find((s) => /^[\p{L} .'-]+,\s*[\p{L} .'-]+(?:,\s*[\p{L} .'-]+)?(?:\s*-?\s*\d{5,6})?$/u.test(s) && s.length < 60 && s !== name && extractSkills(s).length === 0 && !TITLE_WORDS.test(s));
  return {
    name,
    email,
    phone: phoneSource?.match(PHONE_RE)?.[0].trim() ?? null,
    location: place ?? null,
    links,
  };
}

/** Whole years of work, counting overlapping jobs once. */
export function totalYears(entries: Entry[]): number {
  const spans = entries
    .filter((e) => e.dates?.start != null && e.dates.end != null && e.dates.end >= e.dates.start)
    .map((e) => [e.dates!.start!, e.dates!.end! + 1] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  let months = 0;
  let edge = -Infinity;
  for (const [start, end] of spans) {
    months += Math.max(0, end - Math.max(start, edge));
    edge = Math.max(edge, end);
  }
  return Math.round((months / 12) * 10) / 10;
}

/**
 * No real word is 120 characters long and no real line is 1,000. Cutting both down first keeps every
 * pattern below fast, whatever someone uploads.
 */
export const tidy = (raw: string) =>
  raw.replace(/\S{120,}/g, (run) => run.slice(0, 120)).replace(/[^\n]{1000}/g, (chunk) => `${chunk}\n`);

export function parseResume(input: string, layout: Layout, now: Date): ParsedResume {
  const raw = tidy(input);
  const lines = toLines(raw);
  const sections: ParsedResume["sections"] = [];
  const body = new Map<SectionKind, Line[]>();
  let open: SectionKind | null = null;
  const preamble: Line[] = [];

  for (const line of lines) {
    const heading = line.bullet ? null : asHeading(line.text);
    if (heading) {
      open = heading.kind;
      sections.push({ ...heading, heading: line.text.replace(/[:\s]+$/, "") });
      if (!body.has(open)) body.set(open, []);
      continue;
    }
    if (open) body.get(open)!.push(line);
    else preamble.push(line);
  }

  const get = (k: SectionKind) => body.get(k) ?? [];
  const experience = readEntries(get("experience"), now);
  const projects = readEntries(get("projects"), now);
  const plain = (k: SectionKind) => get(k).map((l) => l.text);

  const listed = new Set(extractSkills(plain("skills").join("\n")).map((h) => h.skill.name));
  const proofLines = [
    ...[...experience, ...projects].flatMap((e) => [...e.bullets, [e.title, e.org].filter(Boolean).join(", ")]),
    ...plain("achievements"),
    ...plain("publications"),
  ].filter(Boolean);
  const proofs = new Map<string, string[]>();
  for (const line of proofLines) {
    for (const hit of extractSkills(line)) {
      const seen = proofs.get(hit.skill.name) ?? [];
      if (seen.length < 3) seen.push(line);
      proofs.set(hit.skill.name, seen);
    }
  }
  const skills = extractSkills(raw).map(({ skill, count }) => ({
    name: skill.name,
    listed: listed.has(skill.name),
    proof: proofs.get(skill.name) ?? [],
    count,
  }));

  const summary = plain("summary").join(" ").trim();
  return {
    contact: readContact(raw, preamble.length ? preamble : lines),
    summary: summary || null,
    sections,
    experience,
    projects,
    education: readEducation(get("education"), now),
    certifications: plain("certifications"),
    achievements: plain("achievements"),
    skills,
    years: totalYears(experience),
    words: raw.split(/\s+/).filter(Boolean).length,
    bulletGlyphs: [...new Set(lines.flatMap((l) => (l.glyph ? [l.glyph] : [])))],
    layout,
  };
}
