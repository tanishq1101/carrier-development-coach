export type TabId = "overview" | "resume" | "skills" | "plan" | "jobs" | "funding" | "interview" | "portfolio" | "coach" | "settings";

/** Openers shown above an empty chat, per tab. Each one has a built-in answer in engines/coach.ts. */
export const STARTERS: Record<TabId, string[]> = {
  overview: ["What should I do next?", "What's holding my readiness back?", "Plan my week"],
  resume: ["Why did I get this score?", "Rewrite my weakest bullet", "Which keywords am I missing?"],
  skills: ["What should I learn first?", "How long until I'm ready?", "Which other roles fit me?"],
  plan: ["Plan my week", "Which task matters most?", "What should I learn first?"],
  jobs: ["Which job should I apply to?", "How do I stand out in this application?", "How do I talk about salary?"],
  funding: ["Can I get training paid for?", "What should I learn first?", "Which job should I apply to?"],
  interview: ["Ask me a practice question", "How do I answer \"tell me about yourself\"?", "What went wrong last time?"],
  portfolio: ["What should my portfolio show?", "Rewrite my weakest bullet"],
  coach: ["What should I do next?", "Plan my week", "Ask me a practice question", "I got rejected"],
  settings: ["What should I do next?"],
};
