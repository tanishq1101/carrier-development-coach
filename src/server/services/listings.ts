import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { env } from "../env";
import { getDb, schema } from "../db";
import { readJob, type JobNeeds } from "../engines/jd-match";
import type { Market } from "../engines/skills-gap";
import { inCountry, titleFit } from "../engines/job-rank";
import { findRole } from "../engines/taxonomy";
import { htmlToText } from "../engines/text";
import { boardsFor, searchBoards } from "./boards";

/**
 * Live job listings from public feeds, cached in the database so one refresh serves everyone.
 * There are no sample listings: when a feed is down the page says so.
 */

export type Listing = typeof schema.listing.$inferSelect;
type Fetched = Omit<Listing, "fetchedAt" | "needs"> & { needs?: JobNeeds };

const FRESH_MS = 6 * 3600_000;
const RETRY_MS = 15 * 60_000;
const KEEP_MS = 21 * 86400_000;
const MAX_DESCRIPTION = 12_000;

export const SOURCES: Record<string, { label: string; home: string | null }> = {
  employer: { label: "Employers' own sites", home: null },
  himalayas: { label: "Himalayas", home: "https://himalayas.app" },
  remotive: { label: "Remotive", home: "https://remotive.com" },
  jobicy: { label: "Jobicy", home: "https://jobicy.com" },
  arbeitnow: { label: "Arbeitnow", home: "https://www.arbeitnow.com" },
  adzuna: { label: "Adzuna", home: "https://www.adzuna.com" },
};

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "career-coach-listings/1.0" },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`answered ${res.status}`);
  return res.json();
}

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const when = (v: unknown) => {
  const d = typeof v === "number" ? new Date(v * 1000) : typeof v === "string" && v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};
/** Listings are other people's data: only ordinary web links get through. */
const link = (v: unknown) => (/^https?:\/\//i.test(str(v)) ? str(v) : "");

function pay(min: unknown, max: unknown, currency: unknown, period?: unknown) {
  const n = [Number(min), Number(max)].filter((x) => x > 0);
  if (!n.length) return null;
  const amount = [...new Set(n)].map((x) => Math.round(x).toLocaleString("en-US")).join(" to ");
  const per = { annual: "a year", yearly: "a year", monthly: "a month", hourly: "an hour", weekly: "a week" }[str(period).toLowerCase()];
  return [str(currency), amount, per].filter(Boolean).join(" ");
}

function places(all: string[], asked: string | null) {
  if (all.length <= 4) return all.join(", ") || "Anywhere";
  const first = all.find((p) => p.toLowerCase() === asked?.toLowerCase()) ?? all[0];
  return `${first} and ${all.length - 1} other countries`;
}

type Raw = Record<string, unknown>;
type Feed = { source: string; key: string; load: () => Promise<Fetched[]> };

function himalayas(query: string, country: string | null, page = 1, seniority: "Entry-level" | null = null): Feed {
  const params = new URLSearchParams({ q: query, page: String(page), ...(country && { country }), ...(seniority && { seniority }) });
  return {
    source: "himalayas",
    key: `himalayas:${query.toLowerCase()}:${country?.toLowerCase() ?? "any"}:${page}${seniority ? ":entry" : ""}`,
    load: async () =>
      arr(((await getJson(`https://himalayas.app/jobs/api/search?${params}`)) as Raw).jobs).map((v) => {
        const j = v as Raw;
        return {
          id: `himalayas:${str(j.guid) || str(j.applicationLink)}`,
          source: "himalayas",
          title: str(j.title),
          company: str(j.companyName),
          location: places(arr(j.locationRestrictions).map(str).filter(Boolean), country),
          remote: true,
          url: link(j.applicationLink) || link(j.guid),
          description: str(j.description),
          salary: pay(j.minSalary, j.maxSalary, j.currency, j.salaryPeriod),
          postedAt: when(j.pubDate),
        };
      }),
  };
}

const remotive: Feed = {
  source: "remotive",
  key: "remotive",
  load: async () =>
    arr(((await getJson("https://remotive.com/api/remote-jobs")) as Raw).jobs).map((v) => {
      const j = v as Raw;
      return {
        id: `remotive:${str(j.id)}`, source: "remotive", title: str(j.title), company: str(j.company_name),
        location: str(j.candidate_required_location) || "Anywhere", remote: true, url: link(j.url), description: str(j.description),
        salary: str(j.salary) || null, postedAt: when(j.publication_date),
      };
    }),
};

const jobicy: Feed = {
  source: "jobicy",
  key: "jobicy",
  load: async () =>
    arr(((await getJson("https://jobicy.com/api/v2/remote-jobs?count=100")) as Raw).jobs).map((v) => {
      const j = v as Raw;
      return {
        id: `jobicy:${str(j.id)}`, source: "jobicy", title: htmlToText(str(j.jobTitle)), company: htmlToText(str(j.companyName)),
        location: str(j.jobGeo) || "Anywhere", remote: true, url: link(j.url), description: str(j.jobDescription) || str(j.jobExcerpt),
        salary: pay(j.salaryMin ?? j.annualSalaryMin, j.salaryMax ?? j.annualSalaryMax, j.salaryCurrency, j.salaryPeriod ?? "yearly"),
        postedAt: when(j.pubDate),
      };
    }),
};

/** Almost entirely German listings, so it is only read for people looking there. */
const arbeitnow: Feed = {
  source: "arbeitnow",
  key: "arbeitnow",
  load: async () =>
    arr(((await getJson("https://www.arbeitnow.com/api/job-board-api")) as Raw).data).map((v) => {
      const j = v as Raw;
      return {
        id: `arbeitnow:${str(j.slug)}`, source: "arbeitnow", title: str(j.title), company: str(j.company_name), location: str(j.location) || "Germany",
        remote: j.remote === true, url: link(j.url), description: str(j.description), salary: null, postedAt: when(j.created_at),
      };
    }),
};

function employers(query: string, country: string | null): Feed | null {
  if (!country || !boardsFor(country).length) return null;
  return {
    source: "employer",
    key: `employer:${country.trim().toLowerCase()}:${query.toLowerCase()}`,
    load: async () => (await searchBoards(query, country)).map((j) => ({ ...j, id: `employer:${j.id}`, source: "employer" })),
  };
}

const ADZUNA: Record<string, string> = {
  india: "in", "united kingdom": "gb", "united states": "us", australia: "au", canada: "ca", germany: "de", france: "fr", netherlands: "nl", singapore: "sg", "south africa": "za", "new zealand": "nz", spain: "es", italy: "it", poland: "pl", brazil: "br", mexico: "mx", austria: "at", belgium: "be", switzerland: "ch",
};
function adzuna(query: string, country: string | null): Feed | null {
  const code = ADZUNA[country?.toLowerCase() ?? ""];
  if (!env.ADZUNA_APP_ID || !env.ADZUNA_APP_KEY || !code) return null;
  const params = new URLSearchParams({ app_id: env.ADZUNA_APP_ID, app_key: env.ADZUNA_APP_KEY, what: query, results_per_page: "50" });
  return {
    source: "adzuna",
    key: `adzuna:${code}:${query.toLowerCase()}`,
    load: async () =>
      arr(((await getJson(`https://api.adzuna.com/v1/api/jobs/${code}/search/1?${params}`)) as Raw).results).map((v) => {
        const j = v as Raw;
        return {
          id: `adzuna:${str(j.id)}`, source: "adzuna", title: htmlToText(str(j.title)), company: str((j.company as Raw)?.display_name) || "Not named",
          location: str((j.location as Raw)?.display_name), remote: /remote/i.test(str(j.title)), url: link(j.redirect_url), description: str(j.description),
          salary: pay(j.salary_min, j.salary_max, null), postedAt: when(j.created),
        };
      }),
  };
}

/** Returns the feed's listings, refreshing them when they're stale. Falls back to the last good copy. */
async function read(feed: Feed): Promise<{ source: string; listings: Listing[]; ok: boolean; at: Date | null }> {
  const db = await getDb();
  const { listing, feedState } = schema;
  const state = await db.query.feedState.findFirst({ where: eq(feedState.key, feed.key) });
  const stored = async (ids: string[]) => (ids.length ? db.query.listing.findMany({ where: inArray(listing.id, ids) }) : []);
  const age = state ? Date.now() - state.refreshedAt.getTime() : Infinity;
  if (state && age < (state.ok ? FRESH_MS : RETRY_MS)) return { source: feed.source, listings: await stored(state.listingIds), ok: state.ok, at: state.refreshedAt };

  try {
    const now = new Date();
    const rows = [...new Map((await feed.load()).filter((l) => l.title && l.url && l.id.length > feed.source.length + 1).map((l) => [l.id, l])).values()].map((l) => {
      const description = htmlToText(l.description).slice(0, MAX_DESCRIPTION);
      return { ...l, title: l.title.slice(0, 200), company: l.company.slice(0, 120), description, needs: readJob(l.title, description), fetchedAt: now };
    });
    for (let i = 0; i < rows.length; i += 50) {
      const batch = rows.slice(i, i + 50);
      // Ads get edited, and what they ask for is read better over time, so the newest reading replaces the last.
      await db
        .insert(listing)
        .values(batch)
        .onConflictDoUpdate({
          target: listing.id,
          set: {
            fetchedAt: now,
            title: sql`excluded.title`, description: sql`excluded.description`, needs: sql`excluded.needs`,
            location: sql`excluded.location`, url: sql`excluded.url`, salary: sql`excluded.salary`,
          },
        });
    }
    const ids = rows.map((r) => r.id);
    const next = { refreshedAt: now, ok: true, count: ids.length, listingIds: ids };
    await db.insert(feedState).values({ key: feed.key, ...next }).onConflictDoUpdate({ target: feedState.key, set: next });
    await db.delete(listing).where(lt(listing.fetchedAt, new Date(Date.now() - KEEP_MS)));
    return { source: feed.source, listings: await stored(ids), ok: true, at: now };
  } catch (err) {
    console.warn(`[listings] ${feed.source}:`, err instanceof Error ? err.message : err);
    const ids = state?.listingIds ?? [];
    const next = { refreshedAt: new Date(), ok: false, count: ids.length, listingIds: ids };
    await db.insert(feedState).values({ key: feed.key, ...next }).onConflictDoUpdate({ target: feedState.key, set: next });
    return { source: feed.source, listings: await stored(ids), ok: false, at: state?.refreshedAt ?? null };
  }
}

const GERMAN = new Set(["germany", "austria", "switzerland"]);
const ANYWHERE = /\b(anywhere|worldwide|global|international)\b/i;

const MAX_AGE_MS = 90 * 86400_000;

export type FoundListing = Listing & { titleFit: number };

export async function searchListings(input: { query: string; country: string | null; remoteOnly: boolean; entry?: boolean }) {
  const query = input.query.trim().replace(/\s+/g, " ").slice(0, 80);
  const feeds = [
    himalayas(query, input.country),
    himalayas(query, input.country, 2),
    ...(input.entry ? [himalayas(query, input.country, 1, "Entry-level")] : []),
    remotive,
    jobicy,
    ...(input.country && GERMAN.has(input.country.toLowerCase()) ? [arbeitnow] : []),
    input.remoteOnly ? null : employers(query, input.country),
    adzuna(query, input.country),
  ].filter((f): f is Feed => f !== null);
  const results = await Promise.all(feeds.map(read));
  /** These were asked for one country, so their word on where a job can be done is taken. */
  const local = new Set(["himalayas", "adzuna", "employer"]);
  const oldest = Date.now() - MAX_AGE_MS;
  const seen = new Set<string>();
  const listings: FoundListing[] = results
    .flatMap((r) => r.listings)
    // A feed's own search is loose: "Data Analyst" brings back sales jobs that mention data.
    .map((l) => ({ ...l, titleFit: titleFit(l.title, query) }))
    .filter((l) => l.titleFit > 0 && (!l.postedAt || l.postedAt.getTime() > oldest))
    .sort((a, b) => b.titleFit - a.titleFit || (b.postedAt?.getTime() ?? 0) - (a.postedAt?.getTime() ?? 0))
    .filter((l) => {
      if (input.remoteOnly && !l.remote) return false;
      if (input.country && !local.has(l.source) && !ANYWHERE.test(l.location) && !inCountry(l.location, input.country)) return false;
      // The same job is often posted once per city.
      const key = `${l.title}|${l.company}`.toLowerCase().replace(/[^a-z0-9|]+/g, "");
      return seen.has(key) ? false : Boolean(seen.add(key));
    });
  const sources = new Map<string, { source: string; ok: boolean; count: number }>();
  for (const r of results) {
    const prev = sources.get(r.source);
    sources.set(r.source, { source: r.source, ok: (prev?.ok ?? false) || r.ok, count: listings.filter((l) => l.source === r.source).length });
  }
  return { listings, sources: [...sources.values()], readAt: results.map((r) => r.at).filter((d): d is Date => d !== null).sort((a, b) => a.getTime() - b.getTime())[0] ?? null };
}

export async function getListing(id: string) {
  const db = await getDb();
  return db.query.listing.findFirst({ where: eq(schema.listing.id, id) });
}

/** What share of current listings for a role name each skill. */
export async function readMarket(roleName: string): Promise<Market | null> {
  const role = findRole(roleName);
  if (!role) return null;
  await Promise.all([himalayas(role.name, null), himalayas(role.name, null, 2), himalayas(role.name, null, 3)].map(read));
  const db = await getDb();
  const recent = await db.query.listing.findMany({
    columns: { title: true, needs: true, fetchedAt: true },
    where: and(gte(schema.listing.fetchedAt, new Date(Date.now() - 7 * 86400_000))),
    orderBy: desc(schema.listing.fetchedAt),
    limit: 1500,
  });
  const matching = recent.filter((l) => findRole(l.title) === role);
  if (!matching.length) return null;
  const share: Record<string, number> = {};
  for (const l of matching) for (const r of l.needs.requirements) share[r.skill] = (share[r.skill] ?? 0) + 1;
  for (const k of Object.keys(share)) share[k] /= matching.length;
  return { listings: matching.length, readAt: matching[0].fetchedAt.toISOString(), share };
}
