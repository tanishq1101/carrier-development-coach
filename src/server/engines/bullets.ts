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
  "achieved accelerated administered analysed analyzed architected audited automated authored boosted built championed coached collaborated conceived conducted configured consolidated created cut debugged decreased delivered deployed designed developed devised diagnosed directed doubled drafted drove earned eliminated enabled engineered enhanced established evaluated exceeded executed expanded facilitated forecasted formulated founded generated grew guided identified implemented improved increased initiated instituted integrated introduced investigated launched led lowered managed mentored migrated modelled modeled modernised modernized negotiated optimised optimized orchestrated organised organized overhauled oversaw partnered performed piloted pioneered planned presented prevented prioritised prioritized processed produced programmed prototyped published raised ran rebuilt recovered recruited redesigned reduced refactored released researched resolved restructured revamped reviewed saved scaled secured shipped simplified solved spearheaded standardised standardized streamlined strengthened supervised surpassed taught tested trained transformed translated tripled uncovered unified upgraded validated won wrote reconciled audited closed sourced hired onboarded prepared maintained documented monitored coordinated supported answered assembled assessed balanced booked briefed calculated calibrated cared categorised categorized charted cleaned cleared collected compiled composed computed converted counselled curated digitised digitized dispatched edited embedded enforced explained filed fixed fulfilled gathered hosted illustrated inspected installed interviewed issued logged mapped marketed measured merged met moderated moved obtained operated ordered packed posted profiled promoted proposed provided purchased ranked rated received recorded registered removed repaired replaced reported represented responded restored sampled scheduled scored screened selected sent served set shaped sketched sold sorted staffed studied submitted summarised summarized surveyed tracked traced treated triaged tuned tutored updated verified visited wired partnered cooked delivered enrolled guided handled kept made found took gave held brought bought spoke".split(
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

/** Years, versions, class numbers and shift patterns are numbers that say nothing about a result. */
const NOT_RESULTS = [
  /\b(?:19|20)\d{2}\b(?!\s*(?:%|\+)|,\d|\.\d|\s+(?!sales\b)[a-z]{3,}s\b)/g,
  /\b(?:in|since|from|of|during|by|until|till|to|and|jan\w*|feb\w*|mar(?:ch)?|apr\w*|may|june?|july?|aug\w*|sept?\w*|oct\w*|nov\w*|dec\w*)\s+(?:19|20)\d{2}\b/gi,
  /\b(?:java|python|excel|windows|office|angular|react|vue|php|node(?:\.js)?|next(?:\.js)?|html|css|android|ios|oracle|sql server|postgres(?:ql)?|version|ver|v|\.?net|spring boot|class|grade|std|standard|year|phase|round|tier|level|iso|section|chapter|covid|web|industry|part|unit|ward|room|floor|sap|photoshop|autocad|q)\s?-?\s?\d+(?:\.\d+)*\b/gi,
  /\b24\s?[/x]\s?7\b/gi,
  /\b\d+(?:st|nd|rd|th)\b(?!\s+(?:place|percentile|rank|position))/gi,
];
const COUNT = "(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)";
const PERIOD = "(?:hourly|daily|weekly|fortnightly|monthly|quarterly|yearly|hours|days|weeks|months)";
const FIGURE = /(?<![A-Za-z\d.])[$₹€£]?\s?\d[\d,.]*(?![\d]|(?!(?:x|k|m|bn|b|cr|l|ms|s|h|hrs?|mins?|pm|am|percent|lakhs?|crores?)\b)[A-Za-z])/i;
const IN_WORDS = new RegExp(
  `\\b(?:doubled|tripled|quadrupled|halved|dozens|hundreds|thousands|millions)\\b|\\b(?:by|about|nearly|almost|around|over|to) (?:a |one |two )?(?:half|thirds?|quarters?|three[- ]quarters|fifth)\\b|\\b(?:first|second|third|top) (?:place|prize|rank|position)\\b|\\bfrom (?:\\w+ )?${PERIOD} to (?:\\w+ )?${PERIOD}\\b|\\bto zero\\b|\\b${COUNT}[- ](?:[a-z-]+ ){0,2}[a-z]{2,}(?:s|people|staff)\\b`,
  "i",
);

const IRREGULAR: Record<string, string> = {
  build: "Built", lead: "Led", write: "Wrote", run: "Ran", make: "Made", teach: "Taught", drive: "Drove", grow: "Grew", set: "Set",
  cut: "Cut", keep: "Kept", find: "Found", sell: "Sold", rebuild: "Rebuilt", oversee: "Oversaw", take: "Took", give: "Gave", hold: "Held",
  bring: "Brought", win: "Won", meet: "Met", rewrite: "Rewrote", buy: "Bought", send: "Sent", speak: "Spoke", feed: "Fed", get: "Obtained",
  do: "Completed", handle: "Managed", help: "Supported", assist: "Supported", work: "Worked", deal: "Resolved", put: "Put", spend: "Spent",
  embed: "Embedded", exceed: "Exceeded", seed: "Seeded", proceed: "Proceeded", succeed: "Succeeded", focus: "Focused",
};
/** Things that end in -ing and are not something you did: "worked on marketing". */
const NOUN_ING = new Set("marketing engineering accounting pricing branding billing banking catering nursing networking housekeeping computing advertising clothing manufacturing merchandising onboarding packaging plumbing purchasing housing".split(" "));
/** "The preparation of reports" hides "prepared reports". */
const NOUN_VERB: Record<string, string> = {
  preparation: "Prepared", development: "Developed", management: "Managed", implementation: "Implemented", design: "Designed",
  maintenance: "Maintained", creation: "Created", execution: "Executed", planning: "Planned", analysis: "Analysed", collection: "Collected",
  installation: "Installed", organisation: "Organised", organization: "Organized", coordination: "Coordinated", supervision: "Supervised",
  delivery: "Delivered", production: "Produced", documentation: "Documented", testing: "Tested", administration: "Administered",
};
const PERSON = /^(?:the |our |my |senior |junior |new |local |all )*(?:customers?|clients?|students?|patients?|users?|guests?|visitors?|teachers?|doctors?|nurses?|managers?|accountants?|engineers?|colleagues?|staff|teams?|members?|directors?|lawyers?|children|residents?|applicants?|candidates?|developers?|analysts?)\b/i;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Every present-tense form of the verbs above, so "Prepare" and "Manage" are recognised as actions. */
const PRESENT = new Map<string, string>();
for (const p of STRONG) {
  if (/ied$/.test(p)) PRESENT.set(`${p.slice(0, -3)}y`, p);
  else if (/ed$/.test(p)) {
    PRESENT.set(p.slice(0, -1), p);
    PRESENT.set(p.slice(0, -2), p);
    if (/([a-z])\1ed$/.test(p)) PRESENT.set(p.slice(0, -3), p);
  }
}
for (const [now, then] of Object.entries(IRREGULAR)) PRESENT.set(now, then.toLowerCase());

/** The past tense of a verb this file knows, or of anything ending in -ing. Null for other words. */
function past(word: string): string | null {
  const w = word.toLowerCase();
  if (PRESENT.has(w)) return cap(PRESENT.get(w)!);
  if (STRONG.has(w)) return cap(w);
  if (/^[a-z]{3,}ing$/.test(w) && !NOUN_ING.has(w)) {
    const stem = w.slice(0, -3);
    const known = PRESENT.get(stem) ?? PRESENT.get(`${stem}e`) ?? (/([a-z])\1$/.test(stem) ? PRESENT.get(stem.slice(0, -1)) : undefined);
    if (known) return cap(known);
    return cap(/[^aeiou]y$/.test(stem) ? `${stem.slice(0, -1)}ied` : `${stem}ed`);
  }
  return null;
}

/** Openings that say someone else may have done most of it. A rewrite must not claim the whole thing. */
const SHARED = new Set(["Helped", "Assisted", "Participated in", "Contributed to", "Involved in"]);
/** Results a group reached. "Reduced [your part of] costs" isn't English. */
const OUTCOME = new Set("Reduced Increased Improved Grew Cut Boosted Raised Saved Decreased Lowered Achieved".split(" "));

/** "Responsible for managing the API" becomes "Managed the API". */
function strongerOpening(text: string): string | null {
  const weak = WEAK.find(([re]) => re.test(text));
  if (!weak) return null;
  const kind = weak[1];
  const rest = text.replace(weak[0], "").trim().replace(/^the task of\s+/i, "").replace(/^(?:in|to|with)\s+/i, "");
  const [first, ...tail] = rest.split(/\s+/);
  if (!first) return null;
  const shared = SHARED.has(kind);
  const claim = (verb: string, object: string) =>
    !shared ? `${verb} ${object}` : OUTCOME.has(verb) ? `${verb} ${object} by [what you did yourself]` : `${verb} [your part of] ${object}`;

  if (kind === "Worked on") {
    const how = text.match(/^worked (on|with|in|as)\b/i)![1].toLowerCase();
    if (how === "as") return `As ${rest}, [what you did: ran, served, trained]`;
    if (how === "in") return `In ${rest}, [what you did yourself]`;
    if (how === "with") return PERSON.test(rest) || /^(?:a|an|the|our)\s/i.test(rest) ? `Partnered with ${rest}` : `Built [what you made] with ${rest}`;
  }
  if (kind === "Used") {
    const aim = rest.match(/^(.{2,60}?) to (\w+) (.+)$/);
    const verb = aim && past(aim[2]);
    return aim && verb ? `${verb} ${aim[3]} with ${aim[1]}` : `Built [what you made] with ${rest}`;
  }
  if (kind === "Gained experience" || kind === "Learned" || kind === "Exposure to") return `Used ${rest.replace(/^(?:of|about|how to)\s+/i, "")} to [what you made or solved]`;
  if (kind === "Part of") return `In ${rest}, [what you did yourself]`;

  const noun = rest.match(/^(?:the )?([a-z]+) of (?:the )?(.+)$/i);
  const hidden = noun && NOUN_VERB[noun[1].toLowerCase()];
  if (hidden) return claim(hidden, noun[2]);
  if ((kind === "Helped" || kind === "Assisted") && PERSON.test(rest)) return `Supported ${rest}`;
  const verb = past(first);
  // "Cleaning of data" is "cleaned data".
  if (verb && tail.length) return claim(verb, tail.join(" ").replace(/^of\s+(?:the\s+)?/i, ""));
  if (kind === "Handled") return `Managed ${rest}`;
  if (kind === "Participated in") return `In ${rest}, [what you did yourself]`;
  return `[Built / Led / Improved] ${rest}`;
}

export function hasMetric(text: string): boolean {
  if (IN_WORDS.test(text)) return true;
  return FIGURE.test(NOT_RESULTS.reduce((t, re) => t.replace(re, " "), text));
}
export const opensWeak = (text: string) => WEAK.some(([re]) => re.test(text));

/** `ended` is true for a job that is over, where the present tense reads as a mistake. */
export function reviewBullet(text: string, source = "", ended = false): BulletReview {
  const problems: string[] = [];
  const words = text.split(/\s+/).filter(Boolean).length;
  // "Successfully launched" opens with launched.
  const opening = text.replace(/^(?:[A-Za-z]+ly|also|then)\s+/i, "");
  const first = (opening.match(/[A-Za-z-]+/)?.[0] ?? "").toLowerCase();
  const weak = WEAK.find(([re]) => re.test(text));
  const metric = hasMetric(text);
  let score = 100;
  let rewrite = text.replace(/\s*[.;]\s*$/, "");
  const swap = (verb: string) => cap(rewrite.replace(new RegExp(`\\b${first}\\b`, "i"), verb.toLowerCase()));

  if (weak) {
    score -= 30;
    problems.push(`Opens with "${weak[1]}", which describes a duty and hides what you did.`);
    rewrite = strongerOpening(rewrite) ?? rewrite;
  } else if (/^(i|my|we|our)$/.test(first)) {
    score -= 15;
    problems.push("Starts with a pronoun. Start with the action.");
    rewrite = cap(rewrite.replace(/^(?:i|we)\s+(?:have |had |also )?/i, ""));
  } else if (PRESENT.has(first) && !STRONG.has(first)) {
    if (ended) {
      score -= 5;
      problems.push("This job has ended, so write it in the past tense.");
      rewrite = swap(PRESENT.get(first)!);
    }
  } else if (!STRONG.has(first) && !/(ed|ught|uilt|ote)$/.test(first)) {
    const then = /ing$/.test(first) || PRESENT.has(first.replace(/e?s$/, "")) || PRESENT.has(first.replace(/s$/, "")) ? (past(first) ?? past(first.replace(/s$/, "")) ?? past(first.replace(/es$/, ""))) : null;
    score -= then ? 5 : 15;
    problems.push(then ? `Opens with "${cap(first)}". "${then}" is shorter and clearer.` : "Doesn't open with an action verb.");
    if (then) rewrite = swap(then);
  }
  // One line with a verb and a number has made its point.
  if (words < 4 || (words < 7 && !metric)) {
    score -= 20;
    problems.push("Too short to show how you did it.");
    if (!extractSkills(text).length && !/\[/.test(rewrite)) rewrite += " using [tool or method]";
  } else if (words > 38) {
    score -= 15;
    problems.push(`${words} words long. Split it, or cut to the action and the result.`);
  }
  if (!metric) {
    score -= 35;
    problems.push("No number. A size, a time saved, a count or a percentage would show the result.");
    rewrite += ", [result: how many, how much faster, or what it saved]";
  }
  return { text, source, score: Math.max(0, score), problems, rewrite: problems.length && rewrite !== text ? rewrite : null };
}
