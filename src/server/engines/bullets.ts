import { extractSkills } from "./taxonomy";

/**
 * Judges resume lines on the pattern recruiters respond to: what you did, how, and what changed.
 * Rewrites never add facts. Where a fact is missing they leave a [bracket] for the person to fill.
 */

export type BulletReview = {
  text: string;
  source: string;
  score: number;
  problems: string[];
  rewrite: string | null;
};

const STRONG = new Set(
  "achieved accelerated administered analysed analyzed architected audited automated authored boosted built championed coached collaborated conceived conducted configured consolidated created cut debugged decreased delivered deployed designed developed devised diagnosed directed doubled drafted drove earned eliminated enabled engineered enhanced established evaluated exceeded executed expanded facilitated forecasted formulated founded generated grew guided identified implemented improved increased initiated instituted integrated introduced investigated launched led lowered managed mentored migrated modelled modeled modernised modernized negotiated optimised optimized orchestrated organised organized overhauled oversaw partnered performed piloted pioneered planned presented prevented prioritised prioritized processed produced programmed prototyped published raised ran rebuilt recovered recruited redesigned reduced refactored released researched resolved restructured revamped reviewed saved scaled secured shipped simplified solved spearheaded standardised standardized streamlined strengthened supervised surpassed taught tested trained transformed translated tripled uncovered unified upgraded validated won wrote reconciled audited closed sourced hired onboarded prepared maintained documented monitored coordinated supported".split(
    " ",
  ),
);

const WEAK: [RegExp, string][] = [
  [/^(?:was |been )?responsible for\b/i, "Responsible for"],
  [/^(?:was |been )?involved in\b/i, "Involved in"],
  [/^(?:my )?duties (?:included?|involved)\b/i, "Duties included"],
  [/^(?:was |been )?tasked with\b/i, "Tasked with"],
  [/^worked (?:on|with|in|as)\b/i, "Worked on"],
  [/^helped(?: to)?\b/i, "Helped"],
  [/^assisted (?:in|with)?\b/i, "Assisted"],
  [/^participated in\b/i, "Participated in"],
  [/^contributed to\b/i, "Contributed to"],
  [/^handled\b/i, "Handled"],
  [/^(?:gained|got) (?:experience|exposure|knowledge)\b/i, "Gained experience"],
  [/^learn(?:ed|t)\b/i, "Learned"],
  [/^exposure to\b/i, "Exposure to"],
  [/^part of\b/i, "Part of"],
  [/^used\b/i, "Used"],
];

const METRIC =
  /(?:[$₹€£]\s?\d|\d[\d,.]*\s?(?:%|percent|x\b|k\b|m\b|\+|lakhs?|crores?|million|billion|users?|customers?|clients?|hours?|hrs|days?|weeks?|months?|minutes?|mins|seconds?|ms\b|members?|people|engineers?|developers?|students?|projects?|requests?|tickets?|teams?|stores?|pages?|records?|rows?|reports?|tests?|bugs?|features?|apis?|services?|stakeholders?|transactions?|downloads?|orders?|invoices?|candidates?|accounts?|products?|countries|cities|locations?|datasets?|models?)|\b(?:doubled|tripled|halved)\b|\bfrom \d[\d,.]* to \d|\b\d{2,}[\d,]*\b(?!\s*(?:-|–|to)\s*(?:present|\d{4})))/i;

const IRREGULAR: Record<string, string> = {
  building: "Built", leading: "Led", writing: "Wrote", running: "Ran", making: "Made", overseeing: "Oversaw", teaching: "Taught",
  doing: "Completed", taking: "Took", giving: "Gave", finding: "Found", keeping: "Kept", selling: "Sold", driving: "Drove",
  setting: "Set", cutting: "Cut", holding: "Held", bringing: "Brought", handling: "Managed", helping: "Supported", working: "Worked",
  growing: "Grew", winning: "Won", meeting: "Met", rebuilding: "Rebuilt", rewriting: "Rewrote", getting: "Obtained", buying: "Bought",
  creating: "Created", dealing: "Resolved", assisting: "Supported",
};
const BASE: Record<string, string> = {
  build: "Built", lead: "Led", write: "Wrote", run: "Ran", make: "Made", teach: "Taught", drive: "Drove", grow: "Grew", set: "Set",
  cut: "Cut", keep: "Kept", find: "Found", sell: "Sold", rebuild: "Rebuilt", plan: "Planned", ship: "Shipped", debug: "Debugged",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function past(word: string): string | null {
  const w = word.toLowerCase();
  if (IRREGULAR[w]) return IRREGULAR[w];
  if (BASE[w]) return BASE[w];
  if (/^[a-z]{3,}ing$/.test(w)) {
    const stem = w.slice(0, -3);
    return cap(/[^aeiou]y$/.test(stem) ? `${stem.slice(0, -1)}ied` : `${stem}ed`);
  }
  if (/ed$/.test(w)) return cap(w);
  if (STRONG.has(`${w}d`)) return cap(`${w}d`);
  if (STRONG.has(`${w}ed`)) return cap(`${w}ed`);
  return null;
}

/** "Responsible for managing the API" becomes "Managed the API". */
function strongerOpening(text: string): string | null {
  for (const [re] of WEAK) {
    if (!re.test(text)) continue;
    const rest = text.replace(re, "").trim().replace(/^the task of\s+/i, "");
    const [first, ...tail] = rest.split(/\s+/);
    if (!first) return null;
    const verb = past(first);
    if (verb && !["a", "an", "the", "our", "their"].includes(first.toLowerCase())) return [verb, ...tail].join(" ");
    return `[Built / Led / Improved] ${rest}`;
  }
  return null;
}

export const hasMetric = (text: string) => METRIC.test(text);
export const opensWeak = (text: string) => WEAK.some(([re]) => re.test(text));

export function reviewBullet(text: string, source = ""): BulletReview {
  const problems: string[] = [];
  const words = text.split(/\s+/).filter(Boolean).length;
  const first = (text.match(/[A-Za-z-]+/)?.[0] ?? "").toLowerCase();
  const weak = WEAK.find(([re]) => re.test(text));
  let score = 100;
  let rewrite = text.replace(/\s*[.;]\s*$/, "");

  if (weak) {
    score -= 30;
    problems.push(`Opens with "${weak[1]}", which describes a duty and hides what you did.`);
    rewrite = strongerOpening(rewrite) ?? rewrite;
  } else if (/^(i|my|we|our)$/.test(first)) {
    score -= 15;
    problems.push("Starts with a pronoun. Start with the action.");
    rewrite = cap(rewrite.replace(/^(?:i|we)\s+(?:have |had |also )?/i, ""));
  } else if (!STRONG.has(first) && !/(ed|ught|uilt|ote)$/.test(first)) {
    score -= 15;
    problems.push("Doesn't open with an action verb.");
  }
  if (!hasMetric(text)) {
    score -= 35;
    problems.push("No number. A size, a time saved, a count or a percentage would show the result.");
    rewrite += ", [result: how many, how much faster, or what it saved]";
  }
  if (words < 7) {
    score -= 20;
    problems.push("Too short to show how you did it.");
    if (!extractSkills(text).length) rewrite += " using [tool or method]";
  } else if (words > 38) {
    score -= 15;
    problems.push(`${words} words long. Split it, or cut to the action and the result.`);
  }
  return { text, source, score: Math.max(0, score), problems, rewrite: problems.length && rewrite !== text ? rewrite : null };
}
