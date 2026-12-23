import { inCountry, titleFit } from "../engines/job-rank";
import { htmlToText } from "../engines/text";

/**
 * Employers' own job boards, read from the public endpoints their careers pages use. This is where
 * office jobs come from: the listing feeds are nearly all remote.
 */

type System = "lever" | "greenhouse" | "ashby" | "smartrecruiters";
type Posting = {
  id: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  postedAt: Date | null;
  salary: string | null;
  description: string | null;
  /** Where the full text is, for boards whose list leaves it out. */
  detail?: string;
};
export type BoardJob = Omit<Posting, "detail" | "description"> & { description: string };

/** Employers with jobs in India when this list was checked, December 2026. */
const INDIA: [System, string, string][] = [
  ["lever", "paytm", "Paytm"], ["lever", "meesho", "Meesho"], ["lever", "hevodata", "Hevo Data"], ["lever", "zeta", "Zeta"],
  ["lever", "mindtickle", "Mindtickle"], ["lever", "entrata", "Entrata"], ["lever", "cred", "CRED"], ["lever", "fampay", "FamApp"],
  ["greenhouse", "highradius", "HighRadius"], ["greenhouse", "inmobi", "InMobi"], ["greenhouse", "zenoti", "Zenoti"],
  ["greenhouse", "razorpaysoftwareprivatelimited", "Razorpay"], ["greenhouse", "hackerrank", "HackerRank"], ["greenhouse", "glance", "Glance"],
  ["greenhouse", "groww", "Groww"], ["greenhouse", "druva", "Druva"], ["greenhouse", "sumologic", "Sumo Logic"],
  ["ashby", "sarvam", "Sarvam AI"], ["ashby", "atlan", "Atlan"],
  ["smartrecruiters", "Swiggy", "Swiggy"], ["smartrecruiters", "Nagarro1", "Nagarro"], ["smartrecruiters", "Experian", "Experian"], ["smartrecruiters", "Freshworks", "Freshworks"],
];
/** Employers with offices in many countries, India included. */
const GLOBAL: [System, string, string][] = [
  ["greenhouse", "okta", "Okta"], ["greenhouse", "mongodb", "MongoDB"], ["greenhouse", "zscaler", "Zscaler"], ["greenhouse", "databricks", "Databricks"],
  ["greenhouse", "stripe", "Stripe"], ["greenhouse", "rubrik", "Rubrik"], ["greenhouse", "gitlab", "GitLab"], ["greenhouse", "twilio", "Twilio"], ["greenhouse", "elastic", "Elastic"],
];
const ISO: Record<string, string> = { india: "in", "united kingdom": "gb", "united states": "us", canada: "ca", australia: "au", singapore: "sg", germany: "de", ireland: "ie", netherlands: "nl" };

export const boardsFor = (country: string) => {
  const key = country.trim().toLowerCase();
  return key === "india" ? [...INDIA, ...GLOBAL] : ISO[key] ? GLOBAL : [];
};

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const arr = (v: unknown) => (Array.isArray(v) ? (v as Raw[]) : []);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Raw) : {});
const date = (v: unknown) => {
  const d = v ? new Date(v as string | number) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { accept: "application/json", "user-agent": "career-coach-listings/1.0" }, signal: AbortSignal.timeout(9000), cache: "no-store" });
  if (!res.ok) throw new Error(`answered ${res.status}`);
  return res.json();
}

const READ: Record<System, (slug: string, company: string, country: string, query: string) => Promise<Posting[]>> = {
  lever: async (slug, company) =>
    arr(await getJson(`https://api.lever.co/v0/postings/${slug}?mode=json`)).map((j) => ({
      id: `lever:${slug}:${str(j.id)}`, title: str(j.text), company, location: str(obj(j.categories).location), remote: j.workplaceType === "remote",
      url: str(j.hostedUrl), postedAt: date(j.createdAt), salary: null,
      description: [str(j.description), ...arr(j.lists).map((l) => `<p>${str(l.text)}</p>${str(l.content)}`), str(j.additional)].join("\n"),
    })),
  greenhouse: async (slug, company) =>
    arr(obj(await getJson(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`)).jobs).map((j) => ({
      id: `greenhouse:${slug}:${str(j.id)}`, title: str(j.title), company, location: str(obj(j.location).name), remote: /\bremote\b/i.test(str(obj(j.location).name)),
      url: str(j.absolute_url), postedAt: date(j.first_published) ?? date(j.updated_at), salary: null, description: null,
      detail: `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs/${str(j.id)}`,
    })),
  ashby: async (slug, company) =>
    arr(obj(await getJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}?includeCompensation=true`)).jobs)
      .filter((j) => j.isListed !== false)
      .map((j) => ({
        id: `ashby:${slug}:${str(j.id)}`, title: str(j.title), company,
        location: [str(j.location), str(obj(obj(j.address).postalAddress).addressCountry)].filter(Boolean).join(", "), remote: j.isRemote === true,
        url: str(j.jobUrl), postedAt: date(j.publishedAt), salary: str(obj(j.compensation).compensationTierSummary) || null, description: str(j.descriptionHtml),
      })),
  smartrecruiters: async (slug, company, country, query) =>
    arr(obj(await getJson(`https://api.smartrecruiters.com/v1/companies/${slug}/postings?${new URLSearchParams({ country: ISO[country], limit: "100", q: query })}`)).content).map((j) => ({
      id: `smartrecruiters:${slug}:${str(j.id)}`, title: str(j.name).trim(), company, location: str(obj(j.location).fullLocation) || str(obj(j.location).city), remote: obj(j.location).remote === true,
      url: `https://jobs.smartrecruiters.com/${slug}/${str(j.id)}`, postedAt: date(j.releasedDate), salary: null, description: null,
      detail: `https://api.smartrecruiters.com/v1/companies/${slug}/postings/${str(j.id)}`,
    })),
};

async function fullText(p: Posting): Promise<string> {
  if (p.description !== null || !p.detail) return p.description ?? "";
  const j = obj(await getJson(p.detail));
  // Greenhouse sends HTML that has been escaped once more than it should be.
  if (j.content) return htmlToText(str(j.content));
  const parts = obj(obj(j.jobAd).sections);
  return ["jobDescription", "qualifications", "additionalInformation"].map((k) => obj(parts[k])).map((s) => `<p>${str(s.title)}</p>${str(s.text)}`).join("\n");
}

/** One read of a board serves every search made from this server for half an hour. */
const HOLD_MS = 30 * 60_000;
const held = new Map<string, { at: number; list: Promise<Posting[]> }>();
export const forgetBoards = () => held.clear();

function board(system: System, slug: string, company: string, country: string, query: string) {
  const key = system === "smartrecruiters" ? `${slug}:${country}:${query}` : `${slug}:${country}`;
  const known = held.get(key);
  if (known && Date.now() - known.at < HOLD_MS) return known.list;
  const list = READ[system](slug, company, country, query).then((all) => all.filter((p) => p.title && /^https:\/\//.test(p.url) && (system === "smartrecruiters" || inCountry(p.location, country))));
  if (held.size > 200) held.clear();
  held.set(key, { at: Date.now(), list });
  list.catch(() => held.delete(key));
  return list;
}

const MOST = 45;

/** The jobs on these boards that are close to what was asked for, with their full text. */
export async function searchBoards(query: string, country: string): Promise<BoardJob[]> {
  const place = country.trim().toLowerCase();
  const boards = boardsFor(place);
  const lists = await Promise.allSettled(boards.map(([system, slug, company]) => board(system, slug, company, place, query)));
  if (boards.length && lists.every((l) => l.status === "rejected")) throw new Error("no employer board answered");
  const close = lists
    .flatMap((l) => (l.status === "fulfilled" ? l.value : []))
    .map((p) => ({ p, fit: titleFit(p.title, query) }))
    .filter((x) => x.fit > 0)
    .sort((a, b) => b.fit - a.fit || (b.p.postedAt?.getTime() ?? 0) - (a.p.postedAt?.getTime() ?? 0))
    .slice(0, MOST);
  const full = await Promise.allSettled(close.map(async ({ p: { detail, ...p } }) => ({ ...p, description: await fullText({ ...p, detail }) })));
  return full.flatMap((r) => (r.status === "fulfilled" && r.value.description.length > 80 ? [r.value] : []));
}
