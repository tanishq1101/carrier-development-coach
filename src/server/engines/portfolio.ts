import type { ParsedResume } from "./resume-parser";

export type PortfolioContent = {
  name: string;
  headline: string;
  about: string;
  location: string | null;
  /** Shown only when the owner turns it on. */
  email: string | null;
  showEmail: boolean;
  links: { label: string; url: string }[];
  skills: string[];
  projects: { title: string; org: string; when: string | null; points: string[] }[];
  experience: { title: string; org: string; when: string | null; points: string[] }[];
  education: { degree: string; school: string; year: number | null }[];
};

/** Builds a first draft from a resume. Leaves out the phone number and email by default. */
export function draftPortfolio(resume: ParsedResume, fallbackName: string, role: string | null): PortfolioContent {
  const label = { linkedin: "LinkedIn", github: "GitHub", website: "Website" };
  const entry = (e: ParsedResume["experience"][number]) => ({ title: e.title, org: e.org, when: e.dates?.raw ?? null, points: e.bullets.slice(0, 4) });
  const proven = resume.skills.filter((s) => s.proof.length).map((s) => s.name);
  const rest = resume.skills.filter((s) => !s.proof.length).map((s) => s.name);
  return {
    name: resume.contact.name ?? fallbackName,
    headline: resume.experience[0]?.title || role || "",
    about: resume.summary ?? "",
    location: resume.contact.location,
    email: resume.contact.email,
    showEmail: false,
    links: resume.contact.links.map((l) => ({ label: label[l.kind], url: l.url })),
    skills: [...proven, ...rest].slice(0, 18),
    projects: resume.projects.slice(0, 6).map(entry),
    experience: resume.experience.slice(0, 6).map(entry),
    education: resume.education.map(({ degree, school, year }) => ({ degree, school, year })),
  };
}
