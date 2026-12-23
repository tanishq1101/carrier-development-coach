import type { AtsReport } from "./ats";
import { reviewBullet } from "./bullets";
import type { CycleView } from "./cycle";
import type { InterviewReport } from "./interview";
import { QUESTIONS } from "./question-bank";
import type { SkillsReport } from "./skills-gap";
import { findSkill } from "./taxonomy";
import { thisWeek } from "./week";

/**
 * The coach when no AI key is set. It answers from the person's own results,
 * and says so plainly when a question is outside what it can work out.
 */

export type CoachContext = {
  name: string;
  targetRole: string | null;
  level: string;
  hoursPerWeek: number;
  cycleNumber: number;
  cycle: CycleView;
  ats: AtsReport | null;
  skills: SkillsReport | null;
  tasks: { title: string; detail: string; hours: number; status: string }[];
  jobs: { title: string; company: string; status: string; matchScore: number | null }[];
  interview: InterviewReport | null;
};



const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
const none = (what: string, where: string) => `I can't answer that yet because ${what}. ${where}`;

type Rule = { when: RegExp; say: (c: CoachContext, q: string) => string };

const RULES: Rule[] = [
  {
    when: /\b(rewrite|improve|fix|reword|rephrase)\b.*\b(bullet|line|sentence|point)\b|\b(bullet|line)\b.*\b(rewrite|better)\b/i,
    say: (c, q) => {
      const given = q.match(/["“](.{15,})["”]/)?.[1] ?? q.match(/:\s*(.{20,})$/)?.[1];
      const review = given ? reviewBullet(given) : c.ats?.bullets.find((b) => b.rewrite);
      if (!review) return c.ats ? "Your bullets already open with actions and show numbers. Paste any line in quotes and I'll check it." : none("there's no resume yet", "Add one in the Resume tab, or paste a line here in quotes.");
      if (!review.rewrite) return "That line works: it opens with an action and shows a result. Leave it.";
      return `**Before:** ${review.text}\n\n**After:** ${review.rewrite}\n\nWhy:\n${list(review.problems)}\n\nFill in the brackets with something true. An honest estimate is fine if you can explain it in an interview.`;
    },
  },
  {
    when: /\b(ask me|practi[cs]e question|test me|quiz me|mock question)\b/i,
    say: (c) => {
      const gaps = new Set(c.skills?.path.map((p) => p.skill));
      const core = new Set(c.skills?.rows.filter((r) => r.tier === "core").map((r) => r.skill));
      const pool = QUESTIONS.filter((x) => x.kind === "technical" && x.level === 1 && (gaps.has(x.skill) || core.has(x.skill)));
      const from = pool.length ? pool : QUESTIONS.filter((x) => x.kind === "behavioural");
      const pick = from[(c.tasks.length + (c.interview?.score ?? 0) + new Date().getUTCMinutes()) % from.length];
      return `${pick.prompt}\n\nA strong answer covers:\n${list(pick.points.map((p) => p.label))}\n\nTake a minute and say it out loud. For a scored attempt, use the Interview tab.`;
    },
  },
  {
    when: /tell me about yourself|introduce (?:myself|yourself)|walk me through/i,
    say: (c) => {
      const best = c.ats?.bullets.at(-1);
      return `Keep it under 90 seconds, in three parts:\n- **Now:** what you do or study, in one sentence\n- **Proof:** one achievement with a number\n- **Next:** why that leads to ${c.targetRole ? `a ${c.targetRole} role` : "this role"}${best && best.score >= 70 ? `\n\nFor the proof, your strongest line is: "${best.text}"` : ""}\n\nLeave out school history and hobbies unless they ask.`;
    },
  },
  {
    when: /\b(ats|score|resume|cv)\b.*\b(why|low|bad|improve|increase|raise|better|fix|get)\b|\b(why|improve|raise|fix)\b.*\b(score|resume|cv|ats)\b/i,
    say: (c) => {
      if (!c.ats) return none("there's no resume yet", "Add one in the Resume tab.");
      const lost = [...c.ats.checks].sort((a, b) => b.max - b.points - (a.max - a.points)).filter((k) => k.points < k.max).slice(0, 3);
      if (!lost.length) return "You have full marks on every check. Put your time into skills and applications.";
      return `You're at **${c.ats.score} out of 100**. Most of the missing points are here:\n${list(lost.map((k) => `**${k.label}**, ${k.points} of ${k.max}. ${k.summary}.`))}\n\nDo this first: ${c.ats.next[0] ?? "add a number to your weakest bullet."}`;
    },
  },
  {
    when: /\bkeywords?\b/i,
    say: (c) => {
      if (!c.ats) return none("there's no resume yet", "Add one in the Resume tab.");
      if (!c.ats.role) return none("you haven't set a target role", "Choose one in Settings and I'll compare your resume with it.");
      if (!c.ats.keywords.missing.length) return `Your resume names every core and common skill for a ${c.ats.role}.`;
      return `For a ${c.ats.role}, your resume doesn't mention:\n${list(c.ats.keywords.missing.slice(0, 8))}\n\nAdd only the ones you've really used, inside a job or project line. The rest belong in your plan.`;
    },
  },
  {
    when: /\b(fund(?:ed|ing)?|subsid(?:y|ies)|stipend|grants?|scholarships?|government scheme|free (?:course|training)|paid for|afford|education loan)\b/i,
    say: () => "The Funding tab lists official schemes for your country: paid placements, free training, grants and loans. Each one says what you get, who can have it and where to apply.\n\nPick the line that describes you, then check the rules on the official page before you count on the money. If someone offers to get you in for a fee, stop and use the official link.",
  },
  {
    when: /\b(learn|study|course|skill gap|gaps?|missing skills?)\b/i,
    say: (c, q) => {
      const named = q.split(/[^A-Za-z0-9+#./ ]+/).flatMap((p) => p.split(" ")).map(findSkill).find(Boolean);
      const step = named ? c.skills?.path.find((p) => p.skill === named.name) : undefined;
      if (named && !step) return `**${named.name}** takes roughly ${named.hours} hours to reach the point of using it on a small project.${named.learn ? ` Start here: ${named.learn}` : ""}\n\nBuild one small thing with it as you go. A project is what turns it from a word on your resume into proof.`;
      if (!c.skills) return none("I haven't compared you with a role yet", "Run a check in the Skills tab first.");
      const steps = step ? [step] : c.skills.path.slice(0, 3);
      if (!steps.length) return `You already show every key skill for a ${c.skills.role}. Apply to jobs and practise interviews.`;
      return `${step ? "" : `In this order, for a ${c.skills.role}:\n\n`}${steps.map((s) => `**${s.skill}** (about ${s.hours} hours). ${s.why} ${s.project}${s.link ? ` Start here: ${s.link}` : ""}`).join("\n\n")}`;
    },
  },
  {
    when: /\bhow long\b|\bhow ready\b|\bwhen (?:will|can) i\b|\bready\b/i,
    say: (c) => {
      if (!c.skills) return none("I haven't compared you with a role yet", "Run a check in the Skills tab first.");
      const core = c.skills.path.filter((p) => c.skills!.rows.find((r) => r.skill === p.skill)?.tier === "core");
      const hours = core.reduce((n, p) => n + p.hours, 0);
      if (!hours) return `You cover the core skills for a ${c.skills.role} now. You don't need to wait. Start applying and use interviews to find the weak spots.`;
      return `Your core gaps for a ${c.skills.role} add up to about **${hours} hours**. At ${c.hoursPerWeek} hours a week that is ${Math.ceil(hours / c.hoursPerWeek)} weeks.\n\nDon't wait for all of it. Start applying once you've done ${core[0].skill}, because interviews will show you which gaps employers mind.`;
    },
  },
  {
    when: /\b(other|different|alternative|which)\b.*\b(roles?|careers?|paths?)\b|\bswitch\b|\bcareer change\b/i,
    say: (c) => {
      if (!c.skills) return none("I haven't compared you with a role yet", "Run a check in the Skills tab first.");
      if (!c.skills.alternatives.length) return "Your resume doesn't show enough skills for me to suggest another role. Add your projects and coursework, then ask again.";
      return `You're a ${c.skills.score}% fit for ${c.skills.role}. With the same skills:\n${list(c.skills.alternatives.map((a) => `${a.role}, ${a.score}%`))}\n\nIf one of those is higher and you'd enjoy the work, set it as your target in Settings and compare the gaps.`;
    },
  },
  {
    when: /\b(week|schedule|timetable|routine|plan my)\b/i,
    say: (c) => {
      const open = c.tasks.filter((t) => t.status !== "done");
      if (!open.length) return c.ats ? "Your plan is empty. Run a skills check and its steps will be added." : "Start with your resume. The fixes it finds become your plan.";
      const picked = thisWeek(open, c.hoursPerWeek).map((t) => `**${t.title}**, ${t.hours} ${t.hours === 1 ? "hour" : "hours"}${t.hours > c.hoursPerWeek ? ", so it runs past this week" : ""}`);
      return `You've set aside ${c.hoursPerWeek} hours a week. Use them like this:\n${list(picked)}\n\nPut the first one on tomorrow, before anything else can take the time.`;
    },
  },
  {
    when: /\b(most important|matters most|which task|priority|first task)\b/i,
    say: (c) => {
      const t = c.tasks.find((x) => x.status !== "done");
      return t ? `**${t.title}**\n\n${t.detail}` : "Nothing is open in your plan. Run a skills check to fill it.";
    },
  },
  {
    when: /\bsalary|negotiat|compensation|\bctc\b|\bpay\b/i,
    say: () =>
      "I don't give salary figures, because I'd be guessing. Here's how to handle the conversation:\n- Find three recent listings for the same role, level and city that show pay. The Jobs tab shows pay when the employer published it.\n- If they ask first, say: \"What range have you set for this role?\"\n- Name a number at the top of what you found, then stop talking.\n- If the base can't move, ask about joining date, bonus, learning budget or a review in six months.",
  },
  {
    when: /\b(reject|rejected|rejection|didn'?t get|no reply|ghosted|failed|demotivat|give up|discouraged|frustrat)/i,
    say: (c) => {
      const applied = c.jobs.filter((j) => j.status !== "saved").length;
      return `That's hard, and one rejection says little about you. The useful question is where you're being stopped:\n- **No replies:** the resume isn't getting through.${c.ats ? ` Yours scores ${c.ats.score}.` : ""} Work on that and on applying to closer matches.\n- **Rejected after interviews:** the resume works. Practise answers.${c.interview ? ` Your last practice scored ${c.interview.score}.` : ""}\n- **Rejected at the end:** you're good enough. Ask for one line of feedback and keep going.\n\n${applied ? `You've sent ${applied} ${applied === 1 ? "application" : "applications"} from here. ` : ""}Which of the three is it?`;
    },
  },
  {
    when: /\b(stand out|cover letter|application|tailor)\b/i,
    say: (c) => {
      const j = c.jobs.find((x) => x.status === "saved") ?? c.jobs[0];
      return `${j ? `For **${j.title} at ${j.company}**:\n` : ""}- Put the line that best matches the ad at the top of your most recent job\n- Use the ad's own words where they're true of your work\n- Write four sentences to a named person: what you noticed about them, your closest result, and when you can talk\n\n${j ? "Open the job in your tracker for the exact edits and a draft letter." : "Save a job first and I can point to exact edits."}`;
    },
  },
  {
    when: /\b(which|what)\b.*\bjobs?\b|\bapply\b/i,
    say: (c) => {
      const open = c.jobs.filter((j) => j.status === "saved").sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
      if (!open.length) return "You haven't saved any jobs yet. In the Jobs tab, listings are sorted by how well your resume fits. Save the two or three you'd actually take.";
      return `Start with **${open[0].title} at ${open[0].company}**${open[0].matchScore ? `, a ${open[0].matchScore}% match` : ""}.${open.length > 1 ? `\n\nThen:\n${list(open.slice(1, 4).map((j) => `${j.title} at ${j.company}${j.matchScore ? `, ${j.matchScore}%` : ""}`))}` : ""}\n\nAbove 58% is worth applying. Below 40% usually isn't, unless you know someone there.`;
    },
  },
  {
    when: /\b(interview|went wrong|last time|nervous|answer)\b/i,
    say: (c) => {
      if (!c.interview) return "You haven't done a practice interview yet. Do a five-question one in practice mode: you get feedback after each answer.\n\nFor stories, use this order: the situation in one sentence, what you had to do, what **you** did, and what changed, with a number.";
      const r = c.interview;
      return `Your last interview scored **${r.score}**. ${r.summary}\n\nWork on these:\n${list(r.fixes)}${r.weakest ? `\n\nTry this one again out loud: "${r.weakest.question}"` : ""}`;
    },
  },
  {
    when: /\bportfolio|website|showcase\b/i,
    say: (c) => `Show two or three projects, not ten. For each one:\n- The problem, in one sentence\n- What you decided and why\n- What changed, with a number\n- A link someone can open\n\n${c.ats?.bullets.length ? "The Portfolio tab has a draft made from your resume. Edit it and publish when you're happy." : "Add your resume and the Portfolio tab will draft one for you."}`,
  },
  {
    when: /\b(holding|weakest|readiness|stuck)\b/i,
    say: (c) => {
      const label = { resume: "your resume", skills: "your skills", plan: "your plan", jobs: "your applications", interview: "interviews" };
      const parts = Object.entries(c.cycle.parts) as [keyof typeof label, number | null][];
      const unmeasured = parts.filter(([, v]) => v === null).map(([k]) => label[k]);
      const low = parts.filter((p): p is [keyof typeof label, number] => p[1] !== null).sort((a, b) => a[1] - b[1])[0];
      return `Your readiness is **${c.cycle.readiness}**.${low ? ` The lowest part is ${label[low[0]]}, at ${low[1]}.` : ""}${unmeasured.length ? ` Nothing has been measured yet for ${unmeasured.join(", ")}, and those count as zero.` : ""}\n\nNext: **${c.cycle.next.title}.** ${c.cycle.next.detail}`;
    },
  },
  {
    when: /\b(next|start|begin|what (?:should|do|can) i|help|hi|hello|hey)\b/i,
    say: (c) => `**${c.cycle.next.title}.** ${c.cycle.next.detail}`,
  },
];

export function ruleCoach(question: string, context: CoachContext): string {
  const rule = RULES.find((r) => r.when.test(question));
  if (rule) return rule.say(context, question);
  return `I can't answer that one without an AI model connected. From your own results I can help with:\n${list(["what to do next, and a plan for the week", "why your resume scored what it did, and rewriting a line", "what to learn first and how long it takes", "which job to apply to", "practice questions and your last interview"])}`;
}
