import clsx from "clsx";
import { Check, CircleDashed, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { AddJobForm, SaveButton, StatusSelect } from "@/components/jobs/controls";
import { RoleInput } from "@/components/profile-form";
import { BandIcon, ScoreDial } from "@/components/ui/charts";
import { LoadingNote } from "@/components/ui/loading-note";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink, Chip, Empty, Panel, inputStyle } from "@/components/ui/primitives";
import { StageHead } from "@/components/ui/stage-head";
import { ago, plural } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/job-status";
import { requireUser } from "@/server/auth/session";
import { jobsSteps } from "@/server/engines/steps";
import { currentCycle } from "@/server/services/cycle";
import { AppError } from "@/server/services/errors";
import { findJobs, JOB_STATUSES, listJobs, type JobSearch, type ScoredListing } from "@/server/services/jobs";
import { SOURCES } from "@/server/services/listings";
import { getProfile } from "@/server/services/profile";

export const metadata: Metadata = { title: "Jobs" };

const VIEWS = [
  { id: "find", label: "Find", href: "/dashboard/jobs" },
  { id: "tracker", label: "Tracker", href: "/dashboard/jobs?view=tracker" },
  { id: "add", label: "Add one you found", href: "/dashboard/jobs?view=add" },
];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function JobsPage({ searchParams }: PageProps<"/dashboard/jobs">) {
  const user = await requireUser();
  const params = await searchParams;
  const view = VIEWS.find((v) => v.id === one(params.view))?.id ?? "find";
  const [profile, tracked, cycle] = await Promise.all([getProfile(user.id), listJobs(user.id), currentCycle(user.id)]);
  const searched = params.q !== undefined;
  const query = (one(params.q) ?? profile.targetRole ?? "").slice(0, 80);
  const country = searched ? one(params.country)?.trim().slice(0, 60) || null : profile.country;
  const remoteOnly = searched ? one(params.remote) === "on" : profile.remoteOnly;

  const level = one(params.level) === "any" ? "any" : "mine";
  const sort = one(params.sort) === "newest" ? "newest" : "fit";
  const steps = jobsSteps({
    tracked: tracked.filter((j) => j.status !== "closed").length,
    letters: tracked.filter((j) => j.coverLetter).length,
    applied: cycle.facts.jobsApplied,
    replies: tracked.filter((j) => j.status === "interviewing" || j.status === "offer").length,
  });

  return (
    <>
      <StageHead art="jobs" title="Jobs" steps={steps}>
        Live listings from employers&rsquo; own sites and public job feeds, checked against your resume.
      </StageHead>
      <nav aria-label="Jobs views" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {VIEWS.map((v) => (
          <Link key={v.id} href={v.href} aria-current={view === v.id ? "page" : undefined} className={clsx("-mb-px min-h-11 whitespace-nowrap border-b-[3px] px-3 py-2.5 text-sm font-semibold", view === v.id ? "border-brass" : "border-transparent text-soft hover:text-ink")}>
            {v.label}
            {v.id === "tracker" && tracked.length > 0 && <span className="tabular ml-1.5 text-soft">{tracked.length}</span>}
          </Link>
        ))}
      </nav>

      {view === "add" && (
        <Panel className="max-w-3xl" title="Add a job you found elsewhere" note="It gets the same comparison as the listings here.">
          <AddJobForm />
        </Panel>
      )}

      {view === "tracker" && <Tracker jobs={tracked} />}

      {view === "find" && (
        <>
          <Form action="/dashboard/jobs" key={`${query}|${country}|${remoteOnly}|${level}|${sort}`} className="mb-6 rounded-lg border border-line bg-surface p-4 sm:p-5">
            <div className="grid items-end gap-3 sm:grid-cols-[1.6fr_1fr_auto]">
              <div>
                <label htmlFor="q" className="mb-1.5 block text-sm font-semibold">
                  Role
                </label>
                <RoleInput id="q" name="q" value={query} required />
              </div>
              <div>
                <label htmlFor="country" className="mb-1.5 block text-sm font-semibold">
                  Country
                </label>
                <input id="country" name="country" defaultValue={country ?? ""} maxLength={60} placeholder="Anywhere" className={inputStyle} />
              </div>
              <SubmitButton busy="Searching" className="min-h-12">Search</SubmitButton>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
              <label className="flex min-h-10 items-center gap-2 font-semibold">
                <input type="checkbox" name="remote" defaultChecked={remoteOnly} className="size-5 accent-dado" />
                Remote only
              </label>
              <label className="flex items-center gap-2">
                <span className="font-semibold">Level</span>
                <select name="level" defaultValue={level} className="min-h-10 rounded-md border border-line bg-surface px-2.5">
                  <option value="mine">Close to mine</option>
                  <option value="any">All levels</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <span className="font-semibold">Order</span>
                <select name="sort" defaultValue={sort} className="min-h-10 rounded-md border border-line bg-surface px-2.5">
                  <option value="fit">Best fit first</option>
                  <option value="newest">Newest first</option>
                </select>
              </label>
            </div>
          </Form>
          {query ? (
            <Suspense key={`results|${query}|${country}|${remoteOnly}|${level}|${sort}`} fallback={<LoadingNote>Reading job feeds and employers&rsquo; own sites. The first search for a role takes a few seconds.</LoadingNote>}>
              <Results userId={user.id} query={query} country={country} remoteOnly={remoteOnly} level={level} sort={sort} />
            </Suspense>
          ) : (
            <Empty title="Type a role to search for" />
          )}
        </>
      )}
    </>
  );
}

/** Places to run the same search by hand. The national job boards are run by governments and free to use. */
function elsewhere(query: string, country: string | null): [string, string][] {
  const q = encodeURIComponent(query);
  const l = encodeURIComponent(country ?? "");
  const national: Record<string, [string, string][]> = {
    india: [["Naukri", `https://www.naukri.com/${query.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-jobs`], ["National Career Service", "https://www.ncs.gov.in/"], ["Apprenticeship India", "https://www.apprenticeshipindia.gov.in/"]],
    "united kingdom": [["Find a job (GOV.UK)", `https://findajob.dwp.gov.uk/search?q=${q}`]],
    "united states": [["USAJOBS", `https://www.usajobs.gov/search/results/?k=${q}`]],
    canada: [["Job Bank", `https://www.jobbank.gc.ca/jobsearch/jobsearch?searchstring=${q}`]],
    singapore: [["MyCareersFuture", `https://www.mycareersfuture.gov.sg/search?search=${q}`]],
    australia: [["Workforce Australia", `https://www.workforceaustralia.gov.au/individuals/jobs/search?searchText=${q}`]],
    germany: [["Bundesagentur für Arbeit", `https://www.arbeitsagentur.de/jobsuche/suche?was=${q}`]],
    ireland: [["JobsIreland", "https://jobsireland.ie/"]],
  };
  return [["LinkedIn", `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${l}`], ["Indeed", `https://www.indeed.com/jobs?q=${q}&l=${l}`], ...(national[country?.trim().toLowerCase() ?? ""] ?? [])];
}

async function Results({ userId, query, country, ...search }: { userId: string; query: string; country: string | null } & Pick<JobSearch, "remoteOnly" | "level" | "sort">) {
  let found;
  try {
    found = await findJobs(userId, { query, country, ...search });
  } catch (err) {
    if (err instanceof AppError) return <Empty title="Search is paused">{err.message}</Empty>;
    throw err;
  }
  const down = found.sources.filter((s) => !s.ok).map((s) => SOURCES[s.source]?.label ?? s.source);
  const exact = found.listings.filter((l) => l.exact);
  const close = found.listings.filter((l) => !l.exact);
  const all = `/dashboard/jobs?${new URLSearchParams({ q: query, country: country ?? "", level: "any", ...(search.remoteOnly && { remote: "on" }), ...(search.sort === "newest" && { sort: "newest" }) })}`;
  return (
    <div id="results" className="scroll-mt-20">
      {down.length > 0 && (
        <p className="mb-4 rounded-md bg-warn-wash px-4 py-3 text-sm">
          {down.join(" and ")} didn&rsquo;t answer{found.listings.length ? ", so some jobs are missing." : "."} We&rsquo;ll try again in a few minutes.
        </p>
      )}
      {found.listings.length === 0 && (
        <Empty title={`No live listings for ${query}${country ? ` in ${country}` : ""}`}>
          The sources here are strongest for office and tech work. Try a broader title{country ? " or clear the country" : ""}, or use one of the searches below.
        </Empty>
      )}
      {found.listings[0]?.score === null && (
        <p className="mb-4 text-sm">
          <Link href="/dashboard/resume" className="prose-link">
            Add your resume
          </Link>{" "}
          to see how well you fit each one.
        </p>
      )}
      {exact.length > 0 && <Listings title={`${plural(exact.length, "job")} matching ${query}`} note={search.sort === "fit" && found.listings[0]?.score !== null ? "Best fit first. Jobs above or below your level come after ones that suit it." : undefined} rows={exact} first={10} />}
      {close.length > 0 && <Listings title={`${plural(close.length, "job")} close to it`} note="A neighbouring title that overlaps with the one you searched for." rows={close} first={5} />}
      {found.hidden > 0 && (
        <p className="mt-5 text-sm text-soft">
          {plural(found.hidden, "job")} far from your level {found.hidden === 1 ? "is" : "are"} hidden.{" "}
          <Link href={all} className="prose-link">
            Show all levels
          </Link>
        </p>
      )}
      <div className="mt-8 grid gap-x-10 gap-y-6 rounded-lg border border-line p-5 sm:grid-cols-2 sm:p-6">
        <div>
          <h2 className="text-[1.0625rem]">Look in more places</h2>
          <p className="mt-1.5 text-sm text-soft">No single site has every job. These open the same search. Paste what you find under &ldquo;Add one you found&rdquo;.</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {elsewhere(query, country).map(([name, url]) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noreferrer" className="prose-link">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-[1.0625rem]">Get paid to train</h2>
          <p className="mt-1.5 text-sm text-soft">Paid internships, funded courses and grants from official schemes, with who can have each one.</p>
          <ButtonLink href="/dashboard/funding" tone="plain" size="sm" className="mt-3">
            See funding
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

const LEVEL = { entry: "Entry level", mid: "Mid level", senior: "Senior", lead: "Lead" };

function Listings({ title, note, rows, first }: { title: string; note?: string; rows: ScoredListing[]; first: number }) {
  const rest = rows.slice(first);
  return (
    <section className="mb-8">
      <h2 className="text-[1.25rem]">{title}</h2>
      {note && <p className="mt-1 text-sm text-soft">{note}</p>}
      <Rows rows={rows.slice(0, first)} />
      {rest.length > 0 && (
        <details className="group mt-4">
          <summary className="pressable inline-flex min-h-11 cursor-pointer list-none items-center rounded-md border border-line bg-surface px-4 text-sm font-semibold hover:border-soft group-open:hidden [&::-webkit-details-marker]:hidden">Show {rest.length} more</summary>
          <Rows rows={rest} />
        </details>
      )}
    </section>
  );
}

function Rows({ rows }: { rows: ScoredListing[] }) {
  return (
      <ul className="mt-4 divide-y divide-line rounded-lg border border-line/70 bg-surface shadow-panel">
        {rows.map((l) => (
          <li key={l.id} className="grid gap-x-6 gap-y-3 p-5 sm:grid-cols-[5.5rem_1fr_auto]">
            <div className="flex items-center gap-3 sm:block sm:text-center">
              {l.score !== null && (
                <>
                  <ScoreDial score={l.score} label="Fit" tone={l.score >= 75 ? "good" : l.score >= 40 ? "warn" : "bad"} className="size-16 sm:mx-auto sm:size-20" />
                  <p className="flex items-center gap-1 text-xs text-soft sm:mt-0.5 sm:justify-center">
                    <BandIcon score={l.score >= 75 ? 90 : l.score >= 40 ? 60 : 20} className="size-3.5" />
                    <span className="sm:leading-tight">{l.verdict}</span>
                  </p>
                </>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-[1.125rem] [font-stretch:104%]">{l.title}</h3>
              <p className="mt-1 text-sm">
                <span className="font-semibold">{l.company}</span>
                <span className="text-soft">
                  {l.location || l.remote ? `, ${l.location || "Remote"}` : ""}
                  {l.remote && l.location && !/remote/i.test(l.location) && ", remote"}
                </span>
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {l.salary && <li><Chip kind="good">{l.salary}</Chip></li>}
                {l.level && <li><Chip>{LEVEL[l.level]}</Chip></li>}
                {l.postedAt && <li><Chip kind="outline">Posted {ago(l.postedAt)}</Chip></li>}
                {l.gig && <li><Chip kind="warn">AI training task work</Chip></li>}
              </ul>
              {l.score !== null && (
                <div className="mt-3 space-y-1.5 text-sm">
                  {l.skills.of > 0 && (
                    <p className="font-semibold">
                      You have {l.skills.have} of the {plural(l.skills.of, "skill")} it names
                    </p>
                  )}
                  {l.matched.length > 0 && (
                    <p className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-good" aria-hidden="true" />
                      <span><span className="sr-only">You have: </span>{l.matched.join(", ")}</span>
                    </p>
                  )}
                  {l.missing.length > 0 && (
                    <p className="flex gap-2 text-soft">
                      <CircleDashed className="mt-0.5 size-4 shrink-0 text-bad" aria-hidden="true" />
                      <span>Also asks for {l.missing.join(", ")}</span>
                    </p>
                  )}
                  {l.experience && <p className="text-soft">{l.experience}</p>}
                </div>
              )}
              <details className="mt-3 text-sm">
                <summary className="w-fit font-semibold text-link">Read the ad</summary>
                <p className="mt-2 max-w-[75ch] whitespace-pre-line text-soft [overflow-wrap:anywhere]">
                  {l.description}
                  {l.description.length >= 2400 && "…"}
                </p>
              </details>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:flex-col sm:items-end">
              <SaveButton id={l.id} saved={l.saved} />
              <a href={l.url} target="_blank" rel="noreferrer nofollow" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-link hover:underline">
                {l.source === "employer" ? "View on the employer’s site" : `View on ${SOURCES[l.source]?.label ?? l.source}`} <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </div>
          </li>
        ))}
      </ul>
  );
}

function Tracker({ jobs }: { jobs: Awaited<ReturnType<typeof listJobs>> }) {
  if (!jobs.length)
    return (
      <Empty title="Nothing tracked yet" action={<ButtonLink href="/dashboard/jobs">Find jobs</ButtonLink>}>
        Save a listing or add one you found. Mark it as applied when it&rsquo;s sent, and this stage of the cycle is done.
      </Empty>
    );
  return (
    <div className="grid gap-6">
      {JOB_STATUSES.map((status) => {
        const rows = jobs.filter((j) => j.status === status);
        return rows.length ? (
          <Panel key={status} title={<>{STATUS_LABEL[status]} <span className="tabular font-normal text-soft">{rows.length}</span></>}>
            <ul className="divide-y divide-line">
              {rows.map((j) => (
                <li key={j.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <Link href={`/dashboard/jobs/${j.id}`} className="min-w-0 grow basis-60">
                    <span className="block font-semibold underline-offset-4 hover:underline">{j.title}</span>
                    <span className="text-sm text-soft">
                      {j.company}
                      {j.appliedAt ? `, applied ${ago(j.appliedAt)}` : `, saved ${ago(j.createdAt)}`}
                    </span>
                  </Link>
                  {j.matchScore !== null && <Chip>{j.matchScore}% fit</Chip>}
                  <StatusSelect id={j.id} status={j.status} title={j.title} />
                </li>
              ))}
            </ul>
          </Panel>
        ) : null;
      })}
    </div>
  );
}
