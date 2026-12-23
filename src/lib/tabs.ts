import type { StageId } from "@/server/engines/cycle";
import type { TabId } from "@/lib/coach-starters";

/**
 * Every tab in the portal. The sidebar, mobile bar, command menu and coach all read this list,
 * so adding or removing a feature starts here plus its folder in src/app/dashboard.
 */
export type Tab = { id: TabId; label: string; href: string; stage?: StageId; hint: string };

export const TABS: Tab[] = [
  { id: "overview", label: "Overview", href: "/dashboard", hint: "Where you are and what's next" },
  { id: "resume", label: "Resume", href: "/dashboard/resume", stage: "resume", hint: "Score and fix your resume" },
  { id: "skills", label: "Skills", href: "/dashboard/skills", stage: "skills", hint: "Compare yourself with a role" },
  { id: "plan", label: "Plan", href: "/dashboard/plan", stage: "plan", hint: "Fixes and learning, in order" },
  { id: "jobs", label: "Jobs", href: "/dashboard/jobs", stage: "jobs", hint: "Live listings and your tracker" },
  { id: "interview", label: "Interview", href: "/dashboard/interview", stage: "interview", hint: "Practise or take a secure mock" },
  { id: "funding", label: "Funding", href: "/dashboard/funding", hint: "Paid placements, free training and grants" },
  { id: "coach", label: "Coach", href: "/dashboard/coach", hint: "Ask about any of your results" },
  { id: "portfolio", label: "Portfolio", href: "/dashboard/portfolio", hint: "A public page from your resume" },
  { id: "settings", label: "Settings", href: "/dashboard/settings", hint: "Target role, data and account" },
];

export function tabFor(pathname: string): Tab {
  return [...TABS].sort((a, b) => b.href.length - a.href.length).find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`)) ?? TABS[0];
}
