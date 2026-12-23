import { DIMENSIONS, NOT_COVERED, type Dimension } from "@/lib/interview-labels";
import type { ParsedResume } from "./resume-parser";
import { QUESTIONS, type BankQuestion } from "./question-bank";
import { extractSkills, findRole, findSkill } from "./taxonomy";
import { words } from "./text";

/** Plans interviews and scores answers. Used on its own without an AI key, and as the safety net with one. */

export const PERSONAS = {
  sarah: { name: "Sarah", title: "Hiring manager" },
  david: { name: "David", title: "Tech lead" },
  elena: { name: "Elena", title: "Product manager" },
} as const;
export type PersonaId = keyof typeof PERSONAS;

export type QuestionRubric = {
  skill: string | null;
  points: { label: string; any: string[] }[];
  outline: string;
};

export type PlannedQuestion = {
  kind: "technical" | "behavioural" | "code";
  persona: PersonaId;
  prompt: string;
  seconds: number;
  rubric: QuestionRubric;
};

export type InterviewKind = "technical" | "behavioural" | "mixed";
export type Level = "entry" | "mid" | "senior" | "lead";

const SECONDS = { technical: 150, behavioural: 180, code: 480 } as const;

/** Small seeded generator, so a plan can be reproduced from its seed. */
function random(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s);

const OPENER: Omit<PlannedQuestion, "seconds"> = {
  kind: "behavioural",
  persona: "sarah",
  prompt: "Walk me through your background, and stop at the thing you're proudest of.",
  rubric: {
    skill: "Communication",
    points: [
      { label: "Short path to now", any: ["studied", "started", "currently", "graduated", "worked", "degree", "years"] },
      { label: "One specific achievement", any: ["built", "led", "won", "launched", "designed", "created", "improved", "proud"] },
      { label: "Links to this role", any: ["role", "position", "looking", "next", "why i", "interested", "want to"] },
    ],
    outline: "Three sentences of history, one achievement with a number, and one sentence on why that leads here.",
  },
};

function generic(skill: string): BankQuestion {
  return {
    kind: "technical",
    skill,
    level: 1,
    prompt: `Tell me about the last time you used ${skill}. What was the problem, what did you do, and how did you know it worked?`,
    points: [
      { label: "The problem", any: ["problem", "needed", "because", "issue", "goal", "wanted"] },
      { label: "What you did", any: ["i built", "i used", "i set", "i wrote", "i made", "i created", "i designed", "i ran", "decided", "chose"] },
      { label: "Evidence it worked", any: ["result", "measured", "reduced", "increased", "%", "tested", "after", "saved", "feedback"] },
    ],
    outline: "The need, the choice you made and what you rejected, then the evidence.",
  };
}

export function planInterview(input: {
  role: string;
  level: Level;
  kind: InterviewKind;
  count: number;
  /** Skills to test first: gaps, weak past answers, must-haves from a job ad. */
  focus: string[];
  resume: ParsedResume | null;
  /** Prompts used recently, avoided while there are others left. */
  recent: string[];
  seed: string;
}): PlannedQuestion[] {
  const next = random(input.seed);
  const shuffle = <T>(items: T[]) => items.map((v) => [next(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  const role = findRole(input.role);
  const top = { entry: 1, mid: 2, senior: 3, lead: 3 }[input.level];
  const recent = new Set(input.recent);
  const allowed = (q: BankQuestion) => q.level <= top;
  const fresh = (a: BankQuestion, b: BankQuestion) =>
    Number(recent.has(a.prompt)) - Number(recent.has(b.prompt)) || b.level - a.level;
  const take = (q: BankQuestion, persona: PersonaId): PlannedQuestion => ({
    kind: q.kind,
    persona,
    prompt: q.prompt,
    seconds: SECONDS[q.kind],
    rubric: { skill: q.skill, points: q.points, outline: q.outline },
  });

  const family = role?.family;
  const technicalPersona: PersonaId = family === "engineering" || family === "data" ? "david" : family === "people" ? "sarah" : "elena";
  const soft = new Set(QUESTIONS.filter((q) => q.kind === "behavioural").map((q) => q.skill));
  const skills = [...new Set([...input.focus, ...shuffle(role?.core ?? []), ...shuffle(role?.useful ?? [])])].filter((s) => !soft.has(s));
  const technical: PlannedQuestion[] = [];
  const usedSkills = new Set<string>();
  for (const pass of ["bank", "generic"] as const) {
    for (const s of skills) {
      if (usedSkills.has(s)) continue;
      const bank = shuffle(QUESTIONS.filter((q) => q.kind === "technical" && q.skill === s && allowed(q))).sort(fresh);
      const q = pass === "bank" ? bank[0] : findSkill(s) ? generic(s) : undefined;
      if (!q) continue;
      usedSkills.add(s);
      technical.push(take(q, technicalPersona));
    }
  }

  // A question about something they wrote themselves can't be rehearsed from a list.
  const claims = shuffle(
    [...(input.resume?.experience ?? []), ...(input.resume?.projects ?? [])].flatMap((e) =>
      e.bullets.filter((b) => b.length > 40).map((b) => ({ b, at: e.org || e.title })),
    ),
  );
  const claim = claims[0];
  const own: PlannedQuestion | null = claim
    ? {
        kind: "behavioural",
        persona: "sarah",
        prompt: `Your resume says: "${clip(claim.b, 160)}" What was your own part in that, and what would have happened without you?`,
        seconds: SECONDS.behavioural,
        rubric: {
          skill: null,
          points: [
            { label: "Your own part", any: ["i ", "my part", "my role", "myself", "personally"] },
            { label: "How you did it", any: ["by ", "used", "using", "first", "then", "because", "chose", "decided"] },
            { label: "What changed", any: ["result", "reduced", "increased", "saved", "%", "without", "after", "would have"] },
          ],
          outline: "Separate your work from the team's, explain one choice you made, and give the effect with a number.",
        },
      }
    : null;

  const behavioural = shuffle(QUESTIONS.filter((q) => q.kind === "behavioural" && allowed(q)))
    .sort((a, b) => Number(recent.has(a.prompt)) - Number(recent.has(b.prompt)))
    .map((q, i) => take(q, i % 2 ? "elena" : "sarah"));
  const codeSkills = new Set(["Data Structures and Algorithms", ...skills]);
  const code =
    family === "engineering" || family === "data"
      ? shuffle(QUESTIONS.filter((q) => q.kind === "code" && allowed(q) && codeSkills.has(q.skill))).sort(fresh).map((q) => take(q, "david"))
      : [];

  const n = Math.max(3, Math.min(10, input.count));
  const opener: PlannedQuestion = { ...OPENER, seconds: 120 };
  let out: PlannedQuestion[];
  if (input.kind === "behavioural") out = [opener, ...(own ? [own] : []), ...behavioural];
  else if (input.kind === "technical") {
    const codeAt = code.length ? [code[0]] : [];
    out = [...technical.slice(0, n - codeAt.length - (own ? 1 : 0)), ...(own ? [own] : []), ...codeAt, ...technical.slice(n), ...behavioural];
  } else {
    const nCode = n >= 5 && code.length ? 1 : 0;
    const nTech = Math.max(1, Math.round((n - 1 - nCode) * 0.5));
    const rest = n - 1 - nCode - nTech;
    out = [
      opener,
      ...technical.slice(0, nTech),
      ...code.slice(0, nCode),
      ...[...(own ? [own] : []), ...behavioural].slice(0, rest),
      ...behavioural.slice(rest),
      ...technical.slice(nTech),
    ];
  }
  // When the role has few technical questions, the lists above run on into behavioural ones.
  out.push(...shuffle(QUESTIONS.filter((q) => q.kind === "behavioural")).map((q) => take(q, "sarah")));
  return [...new Map(out.map((q) => [q.prompt, q])).values()].slice(0, n);
}

/* ── Scoring ──────────────────────────────────────────────────────── */

export type AnswerScore = {
  score: number;
  /** Each out of 10. */
  dimensions: Record<Dimension, number>;
  covered: string[];
  missed: string[];
  good: string | null;
  fix: string;
  words: number;
  by: "built-in" | "ai";
};

const WEIGHTS = {
  technical: { signal: 0.45, specificity: 0.2, insight: 0.2, structure: 0.15 },
  code: { signal: 0.6, specificity: 0.05, insight: 0.2, structure: 0.15 },
  behavioural: { specificity: 0.3, structure: 0.3, signal: 0.2, insight: 0.2 },
} as const;

const PASS =
  /^(?:(?:um+|uh|well|sorry|honestly|ok(?:ay)?)[, ]*)*(?:i (?:really )?(?:don'?t|do not) know|no idea|not sure|i'?m not sure|skip|pass|idk|n\/?a|none|nothing)\b/i;
const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;
const clamp = (n: number) => Math.max(0, Math.min(10, Math.round(n * 10) / 10));

/** Whole word for short terms, start of word for stems, so "rate" doesn't match "generate". */
function mentions(text: string, term: string) {
  const edge = /^[a-z0-9]/.test(term) ? "(?<![a-z0-9])" : "";
  const end = term.length <= 3 && /[a-z0-9]$/.test(term) ? "(?![a-z0-9])" : "";
  return new RegExp(edge + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+$/, "\\s") + end, "i").test(text);
}

export function scoreAnswer(q: { kind: PlannedQuestion["kind"]; prompt: string; rubric: QuestionRubric }, answer: string): AnswerScore {
  const text = answer.trim();
  const lower = text.toLowerCase();
  const tokens = q.kind === "code" ? text.split(/[\s(){}[\];,]+/).filter(Boolean) : words(text);
  const n = tokens.length;
  const covered = q.rubric.points.filter((p) => p.any.some((term) => mentions(lower, term))).map((p) => p.label);
  const missed = q.rubric.points.map((p) => p.label).filter((l) => !covered.includes(l));

  if (!n || (PASS.test(text) && n < 25)) {
    return {
      score: 0,
      dimensions: { specificity: 0, structure: 0, insight: 0, signal: 0 },
      covered: [],
      missed: q.rubric.points.map((p) => p.label),
      good: null,
      fix: n ? "Say what you do know, then how you'd find out the rest. That scores far better than a pass." : "No answer was given. Even a partial answer earns something.",
      words: n,
      by: "built-in",
    };
  }

  const numbers = count(text, /\b\d[\d,.]*\s?%?/g);
  const tools = new Set(extractSkills(text).map((h) => h.skill.name)).size;
  const first = count(text, /\b(?:I|I'm|I've|I'd|my)\b/g);
  const team = count(text, /\b(?:we|our|us)\b/gi);
  const because = count(lower, /\b(?:because|so that|since|therefore|which meant|that way|the reason)\b/g);
  const tradeoff = count(lower, /\b(?:trade-?offs?|however|although|instead|rather than|on the other hand|downside|depends|but)\b/g);
  const learned = count(lower, /\b(?:learn(?:ed|t)|realis?z?ed|next time|in hindsight|looking back|differently|since then)\b/g);
  const example = count(lower, /\b(?:for example|for instance|such as|e\.g\.|once|last (?:year|month|week|semester)|at my|in my|when i|when we)\b/g);
  const steps = count(lower, /\b(?:first|then|next|after that|finally|second|third|start(?:ed)? (?:by|with))\b/g);

  const signal = q.rubric.points.length ? (10 * covered.length) / q.rubric.points.length : 5;
  let specificity: number;
  let structure: number;
  if (q.kind === "behavioural") {
    const situation = /\b(?:when|while|at|during|last|there was|we had|i was|our team|the project|my (?:manager|team|internship|job|project))\b/.test(lower);
    const task = /\b(?:needed|had to|goal|problem|because|asked|wanted|deadline|supposed|responsible|issue|challenge)\b/.test(lower);
    const action = /\bI (?:\w+ly )?(?:\w+ed|built|led|wrote|ran|made|took|set|went|spoke|told|began|sat|got|chose|found|cut|kept|put|gave)\b/.test(text);
    const result = /\b(?:result|as a result|in the end|eventually|so we|led to|reduced|increased|improved|saved|finished|delivered|shipped|won|fell|dropped|grew|now)\b/.test(lower) || (numbers > 0 && action);
    structure = 2.5 * [situation, task, action, result].filter(Boolean).length;
    specificity = 1 + Math.min(4, numbers * 2) + Math.min(2, tools) + Math.min(2, example) + (first > team ? 1.5 : 0);
  } else {
    structure = 3 + Math.min(3, steps * 1.5) + Math.min(2, example * 2) + (count(text, /[.!?\n]/g) >= 3 ? 2 : 0);
    specificity = 1.5 + Math.min(4, tools * 1.5) + Math.min(2, numbers) + Math.min(3, example * 2);
  }
  const insight = 1.5 + Math.min(3.5, because * 1.8) + Math.min(3, tradeoff * 1.5) + Math.min(3, learned * 2);

  const dimensions = { specificity: clamp(specificity), structure: clamp(structure), insight: clamp(insight), signal: clamp(signal) };
  const weights = WEIGHTS[q.kind];
  let score = 10 * (Object.keys(weights) as Dimension[]).reduce((s, k) => s + dimensions[k] * weights[k], 0);

  // Length caps: a one-line answer can't be a strong one, however many right words it holds.
  if (q.kind !== "code") {
    if (n < 12) score = Math.min(score, 15);
    else if (n < 30) score = Math.min(score, 38);
    else if (n < 55) score = Math.min(score, 62);
    if (n > 420) score -= 8;
  } else if (n < 12) score = Math.min(score, 20);
  // Pasting the question back or repeating keywords isn't an answer.
  const unique = new Set(tokens.map((t) => t.toLowerCase()));
  if (n >= 20 && unique.size / n < 0.35) score = Math.min(score, 20);
  const asked = new Set(words(q.prompt));
  const novel = [...unique].filter((t) => !asked.has(t)).length;
  if (novel < 6) score = Math.min(score, 10);
  if (q.kind !== "code" && n >= 12 && count(lower, /\b(?:the|a|to|i|and|is|it|was|of|in|that)\b/g) / n < 0.12) score = Math.min(score, 25);

  const weakest = (Object.keys(dimensions) as Dimension[]).sort((a, b) => dimensions[a] * 1 - dimensions[b] * 1)[0];
  const best = (Object.keys(dimensions) as Dimension[]).sort((a, b) => dimensions[b] - dimensions[a])[0];
  const fix =
    q.kind !== "code" && n < 30
      ? "Say more. Aim for about a minute of speech, which is 120 to 150 words."
      : missed.length && dimensions.signal < 7
        ? `${NOT_COVERED}${missed.join(", ").toLowerCase()}.`
        : q.kind === "behavioural" && team > first
          ? "You said \"we\" more than \"I\". Say which part was yours."
          : {
              specificity: "Add one number and name the tools or people involved.",
              structure: q.kind === "behavioural" ? "Tell it in order: the situation, what you had to do, what you did, what changed." : "Give the short answer first, then the steps, then an example.",
              insight: q.kind === "behavioural" ? "Finish with what you learned or would do differently." : "Say why you'd choose that, and what you'd give up.",
              signal: "Go back to the question and answer each part of it.",
            }[weakest];
  const good =
    dimensions[best] >= 6
      ? {
          specificity: "You gave concrete details.",
          structure: "It was easy to follow.",
          insight: "You explained your reasoning.",
          signal: covered.length === q.rubric.points.length ? "You covered every part of the question." : "You covered the main points.",
        }[best]
      : null;
  return { score: Math.round(Math.max(0, Math.min(100, score))), dimensions, covered, missed, good, fix, words: n, by: "built-in" };
}

/* ── Report ───────────────────────────────────────────────────────── */

export type InterviewReport = {
  score: number;
  verdict: "Ready" | "Nearly there" | "Needs practice" | "Start again";
  summary: string;
  dimensions: Record<Dimension, number>;
  strongest: { question: string; why: string } | null;
  weakest: { question: string; why: string } | null;
  fixes: string[];
  /** Average score per skill tested, fed back into the skills tab. */
  skills: Record<string, number>;
  askThem: string;
  by: "built-in" | "ai";
};

const ASK: Record<string, string> = {
  engineering: "What was the last incident this team had, and what changed afterwards?",
  data: "Which decision in the last quarter changed because of this team's work?",
  design: "When design and engineering disagree here, who decides, and what happened last time?",
  product: "What did the team decide not to build this year, and why?",
  marketing: "Which channel would you stop paying for tomorrow if you could, and what's keeping it alive?",
  finance: "Which number do you trust least in the monthly report, and why?",
  operations: "Where does work wait longest in your process today?",
  health: "How many patients does one nurse carry on a night shift here, and what happens when someone calls in sick?",
  people: "What would people who left in the last year say was the reason?",
};

export function reportInterview(
  role: string,
  answers: { kind: PlannedQuestion["kind"]; prompt: string; skill: string | null; score: AnswerScore }[],
): InterviewReport {
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const score = Math.round(avg(answers.map((a) => a.score.score)));
  const dims = Object.fromEntries(
    (Object.keys(DIMENSIONS) as Dimension[]).map((d) => [d, Math.round(avg(answers.map((a) => a.score.dimensions[d])) * 10) / 10]),
  ) as Record<Dimension, number>;
  const ranked = [...answers].sort((a, b) => b.score.score - a.score.score);
  const bySkill = new Map<string, number[]>();
  for (const a of answers) if (a.skill) bySkill.set(a.skill, [...(bySkill.get(a.skill) ?? []), a.score.score]);
  const answered = answers.filter((a) => a.score.words > 0).length;
  const seen = new Set<string>();
  const fixes = [...ranked]
    .reverse()
    // "What you missed" only means something next to the question it was missed in.
    .map((a) => (a.score.fix.startsWith(NOT_COVERED) ? `Question ${answers.indexOf(a) + 1}: ${a.score.fix[0].toLowerCase()}${a.score.fix.slice(1)}` : a.score.fix))
    .filter((f) => (seen.has(f) ? false : seen.add(f)))
    .slice(0, 3);
  const low = (Object.keys(dims) as Dimension[]).sort((a, b) => dims[a] - dims[b])[0];
  const best = ranked[0];
  const worst = ranked.at(-1);
  return {
    score,
    verdict: score >= 75 ? "Ready" : score >= 60 ? "Nearly there" : score >= 35 ? "Needs practice" : "Start again",
    summary:
      answered < answers.length
        ? `You answered ${answered} of ${answers.length} questions. Unanswered ones count as zero.`
        : `Your lowest area was ${DIMENSIONS[low].toLowerCase()}, at ${dims[low]} out of 10.`,
    dimensions: dims,
    strongest: best && best.score.score >= 50 ? { question: best.prompt, why: best.score.good ?? "It was your most complete answer." } : null,
    weakest: worst && worst !== best && worst.score.score < 75 ? { question: worst.prompt, why: worst.score.fix } : null,
    fixes,
    skills: Object.fromEntries([...bySkill].map(([k, v]) => [k, Math.round(avg(v))])),
    askThem: ASK[findRole(role)?.family ?? "operations"],
    by: "built-in",
  };
}

/* ── Integrity ────────────────────────────────────────────────────── */

export const INTEGRITY_EVENTS = {
  left_fullscreen: { label: "Left full screen", cost: 8 },
  tab_hidden: { label: "Switched tab or minimised", cost: 12 },
  window_blur: { label: "Clicked outside the window", cost: 5 },
  paste: { label: "Pasted text", cost: 15 },
  copy: { label: "Copied the question", cost: 5 },
  second_screen: { label: "A second screen was connected", cost: 5 },
  camera_off: { label: "Camera stopped", cost: 8 },
  second_tab: { label: "Opened the interview in another tab", cost: 15 },
  late_answer: { label: "Answered after the time limit", cost: 5 },
} as const;
export type IntegrityType = keyof typeof INTEGRITY_EVENTS;

export function integrityScore(events: { type: string }[]): number {
  const seen = new Map<string, number>();
  for (const e of events) seen.set(e.type, (seen.get(e.type) ?? 0) + 1);
  let lost = 0;
  for (const [type, times] of seen) {
    const cost = INTEGRITY_EVENTS[type as IntegrityType]?.cost ?? 0;
    // One slip is human. Repeats cost full price, up to four times.
    lost += type === "second_screen" ? cost : cost * Math.min(4, times === 1 ? 0.5 : times);
  }
  return Math.max(0, Math.round(100 - lost));
}
