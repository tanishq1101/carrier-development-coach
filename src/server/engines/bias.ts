/**
 * Finds loaded wording in job ads and resumes.
 * The ten categories come from the original Resume Analyser project.
 *
 * The gendered wording rules draw on Gaucher, Friesen and Kay (2011),
 * "Evidence That Gendered Wording in Job Advertisements Exists and Sustains Gender Inequality".
 */

export const BIAS_CATEGORIES = [
  "Gender-coded language",
  "Age",
  "Racial or ethnic",
  "Disability",
  "Socioeconomic",
  "Educational credentials",
  "Cultural fit",
  "Nationality or citizenship",
  "Religion",
  "Physical appearance",
] as const;
export type BiasCategory = (typeof BIAS_CATEGORIES)[number];

export type BiasFlag = {
  category: BiasCategory;
  phrase: string;
  index: number;
  why: string;
  instead: string;
};
export type BiasReport = { flags: BiasFlag[]; score: number };

type Rule = [BiasCategory, RegExp, string, string];

const RULES: Rule[] = [
  ["Gender-coded language", /\b(?:rock ?star|ninja|guru|superhero|wizard)s?\b/gi, "Slang titles put off many qualified people, women more than men.", "Name the actual role and level."],
  ["Gender-coded language", /\b(?:aggressive(?:ly)?|dominant|dominate|ruthless|fearless)\b/gi, "Read as masculine-coded in hiring research.", "\"ambitious\", \"proactive\" or the specific behaviour"],
  ["Gender-coded language", /\b(?:chairman|salesman|foreman|manpower|man-hours|craftsman|businessman|spokesman)\b/gi, "Assumes a man in the role.", "chair, salesperson, supervisor, workforce, person-hours"],
  ["Gender-coded language", /\b(?:he\/she|his\/her|(?<!\w)he will|she will)\b/gi, "Assumes a gender or a binary.", "\"you\" or \"they\""],
  ["Gender-coded language", /\b(?:female|male|ladies|girls|gents) (?:candidates?|applicants?|only|preferred)\b/gi, "Restricts the role by gender, which is unlawful in many countries.", "Remove the restriction."],
  ["Age", /\b(?:young(?: and| &|,)? (?:energetic|dynamic|vibrant|team|professional|candidate)s?|youthful|digital natives?|recent graduates? only|freshers? only)\b/gi, "Signals that older applicants aren't wanted.", "Describe the skill or the level of experience."],
  ["Age", /\b(?:maximum|max\.?|upper) age\b[^.\n]{0,30}|\bage(?: limit)?\s*[:\-]\s*\d{2}[^.\n]{0,20}|\b(?:below|under) \d{2} years(?: of age| old)\b/gi, "An age limit excludes people for something unrelated to the work.", "Remove the age limit."],
  ["Age", /\b(?:overqualified|high[- ]energy)\b/gi, "Often stands in for age.", "State what the job involves day to day."],
  ["Racial or ethnic", /\b(?:native (?:english )?speakers?|mother tongue english|accent[- ]free|neutral accent|no accent)\b/gi, "Excludes fluent speakers by origin.", "\"fluent in English\" with the level you need"],
  ["Racial or ethnic", /\b(?:blacklist(?:ed)?|whitelist(?:ed)?|master\/slave)\b/gi, "Many teams have retired these terms.", "blocklist, allowlist, primary/replica"],
  ["Disability", /\b(?:able[- ]bodied|must be physically fit|normal vision|perfect health|physically fit)\b/gi, "Rules out disabled people without saying what the job needs.", "Name the task, and say adjustments are available."],
  ["Disability", /\b(?:crazy|insane(?:ly)?|lame|crippled|tone[- ]deaf)\b/gi, "Uses a disability or illness as a figure of speech.", "Say it literally: intense, very, weak."],
  ["Socioeconomic", /\b(?:unpaid (?:internship|trial|position|role)|must own (?:a )?(?:car|vehicle|laptop)|own (?:laptop|vehicle) (?:required|mandatory|is a must))\b/gi, "Only people who can afford it can apply.", "Pay for the work, or provide the equipment."],
  ["Educational credentials", /\b(?:tier[- ]?(?:1|one|i)\b(?: colleges?| institutes?| universities)?|top[- ]tier (?:college|university|institute|school)s?|premier institutes?|ivy league|iit\/(?:nit|iim)|iits?\/nits?(?:\/iims?)?|iit or nit)\b/gi, "Filters by where someone studied, whatever they can do.", "List the skill, and accept equivalent experience."],
  ["Educational credentials", /\b(?:degree (?:is )?(?:mandatory|a must)|no (?:career )?gaps?|no backlogs?|minimum \d{2} ?% (?:marks|in|throughout)|\d{2} ?% (?:marks )?(?:throughout|in 10th))/gi, "Rejects capable people over paperwork.", "\"or equivalent practical experience\""],
  ["Cultural fit", /\b(?:cultural? fit|culture[- ]fit|work hard,? play hard|like (?:a )?family|we(?:'| a)re (?:all )?(?:a )?family|beer o'?clock|bro culture|one of us)\b/gi, "\"Fit\" often means \"like us\".", "Describe how the team works, and look for what someone would add."],
  ["Nationality or citizenship", /\b(?:locals? only|(?:us|uk|indian|american|british) (?:nationals?|citizens?|passport holders?) only|only (?:us|uk|indian|american|british) (?:nationals?|citizens?))\b/gi, "Citizenship limits are only lawful for some roles.", "\"must be authorised to work in...\""],
  ["Religion", /\b(?:christian values|hindu only|muslim only|(?:pure )?vegetarians? only|(?:hindu|muslim|christian|sikh|jain|jewish) (?:candidates?|applicants?|preferred))\b/gi, "Selects by belief.", "Remove it."],
  ["Physical appearance", /\b(?:good[- ]looking|attractive|presentable|smart appearance|well[- ]groomed|pleasing personality|clean[- ]shaven|photo(?:graph)? (?:is )?(?:required|mandatory))\b/gi, "Judges looks, which don't predict performance.", "\"professional manner with clients\", if the job needs it"],
];

export function findBias(text: string): BiasReport {
  const flags: BiasFlag[] = [];
  for (const [category, re, why, instead] of RULES) {
    for (const m of text.matchAll(re)) flags.push({ category, phrase: m[0].trim(), index: m.index, why, instead });
  }
  flags.sort((a, b) => a.index - b.index);
  const distinct = new Set(flags.map((f) => f.phrase.toLowerCase())).size;
  return { flags, score: Math.max(0, 100 - distinct * 12) };
}
