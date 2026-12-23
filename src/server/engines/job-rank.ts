import type { Level } from "./jd-match";
import { findRole, type Role } from "./taxonomy";
import { words } from "./text";

/** Decides whether a listing is the job someone searched for, and what order to show them in. */

/** Roles whose ads overlap enough that someone after one would want to see the other. */
const RELATED: string[][] = [
  ["Software Engineer", "Backend Developer", "Full-Stack Developer"],
  ["Software Engineer", "Frontend Developer", "Full-Stack Developer"],
  ["Software Engineer", "Mobile Developer"],
  ["Data Analyst", "Business Analyst"],
  ["Data Scientist", "Machine Learning Engineer"],
  ["Data Engineer", "Backend Developer"],
  ["DevOps Engineer", "Cloud Engineer", "System Administrator"],
  ["UI/UX Designer", "Graphic Designer"],
  ["Digital Marketing Specialist", "Content Writer"],
  ["Product Manager", "Project Manager", "Business Analyst"],
  ["Accountant", "Financial Analyst"],
  ["Customer Success Manager", "Sales Executive"],
  ["Operations Manager", "Administrative Assistant"],
];

const related = (a: Role, b: Role) => RELATED.some((group) => group.includes(a.name) && group.includes(b.name));
/** Words that say how a job is held or graded, and nothing about what it is. */
const FILLER = /^(?:developer|engineer|manager|specialist|analyst|executive|officer|associate|assistant|senior|junior|lead|staff|intern|internship|trainee|remote|hybrid|and|of|the|for|in|with|ii|iii)$/;

/** 1 when the title is the job asked for, about half for a neighbouring one, 0 for something else. */
export function titleFit(title: string, query: string): number {
  const wanted = findRole(query);
  const offered = findRole(title);
  const has = new Set(words(title));
  // Words that narrow the search: "react" in "react developer", but nothing in "data analyst".
  const own = new Set(wanted ? words(wanted.name) : []);
  const narrow = words(query).filter((w) => w.length > 1 && !FILLER.test(w) && !own.has(w));
  const hit = narrow.length ? narrow.filter((w) => has.has(w)).length / narrow.length : 1;
  if (wanted) {
    if (offered === wanted) return narrow.length ? 0.8 + 0.2 * hit : 1;
    if (offered && related(offered, wanted)) return narrow.length && hit === 1 ? 0.7 : 0.55;
    return narrow.length && hit === 1 ? 0.6 : 0;
  }
  return narrow.length && hit >= 0.5 ? hit : 0;
}

const STEPS: Level[] = ["entry", "mid", "senior", "lead"];
/** Steps between a job's level and the person's. Positive is above them. Null when the ad doesn't say. */
export const levelGap = (job: Level | null | undefined, person: Level): number | null => (job ? STEPS.indexOf(job) - STEPS.indexOf(person) : null);

/** Contract work rating or training AI models, posted under ordinary job titles in every country at once. */
export function isGig(title: string, description: string): boolean {
  if (/\b(?:ai (?:model )?(?:trainer|coding expert)|project creation|up ?to \$\d+)/i.test(title)) return true;
  const models = /\b(?:evaluat|review|rat|train|improv|compar)\w*\b[^.\n]{0,80}\b(?:model[- ]generated|(?:ai|language|frontier|llm) (?:models?|systems?|coding agents?|outputs?))\b/i;
  const casual = /\b(?:per hour|hourly|\/ ?hr|\/ ?hour|freelance|independent contractors?|flexible hours|set your own (?:hours|schedule))\b/i;
  return models.test(description) && casual.test(description);
}

export type Rankable = { gig?: boolean; title: number; score: number | null; gap: number | null; postedAt: Date | null };

/** One number to sort by. The title decides most, then fit, then level and age. */
export function rank(l: Rankable, now: number): number {
  const days = l.postedAt ? (now - l.postedAt.getTime()) / 86400_000 : 30;
  const level = l.gap === null ? 0 : l.gap > 0 ? -12 * l.gap : 5 * l.gap;
  return (l.gig ? -30 : 0) + 40 * l.title + 0.6 * (l.score ?? 50) + level - Math.min(12, Math.max(0, days - 7) * 0.25);
}

/* ── Places ───────────────────────────────────────────────────────── */

/** Ads name the city and leave the country out. */
const CITIES: Record<string, RegExp> = {
  india: /\b(?:india|ind|bengaluru|bangalore|hyderabad|mumbai|pune|chennai|gurugram|gurgaon|noida|delhi|ncr|kolkata|ahmedabad|jaipur|kochi|coimbatore|indore|chandigarh|mohali|lucknow|thiruvananthapuram|trivandrum|vadodara|surat|nagpur|visakhapatnam|bhubaneswar)\b/i,
  "united kingdom": /\b(?:united kingdom|uk|gbr|england|scotland|wales|northern ireland|london|manchester|birmingham|edinburgh|glasgow|bristol|leeds|cambridge|oxford|belfast|cardiff)\b/i,
  "united states": /\b(?:united states|usa?|california|new york|texas|washington|san francisco|seattle|austin|chicago|boston|denver|atlanta|los angeles|palo alto|mountain view|santa clara|san mateo)\b|, (?:CA|NY|WA|TX|MA|IL|CO|GA|DC|VA|NC|FL)\b/i,
  canada: /\b(?:canada|toronto|vancouver|montreal|ottawa|calgary|waterloo)\b/i,
  australia: /\b(?:australia|sydney|melbourne|brisbane|perth|canberra|adelaide)\b/i,
  singapore: /\bsingapore\b/i,
  germany: /\b(?:germany|deutschland|berlin|munich|münchen|hamburg|frankfurt|cologne|köln|stuttgart|düsseldorf)\b/i,
  ireland: /\b(?:ireland|dublin|cork|galway|limerick)\b/i,
  netherlands: /\b(?:netherlands|amsterdam|rotterdam|utrecht|eindhoven)\b/i,
};
export const COUNTRIES = Object.keys(CITIES);

export function inCountry(location: string, country: string): boolean {
  const key = country.trim().toLowerCase();
  return CITIES[key]?.test(location) ?? location.toLowerCase().includes(key);
}
