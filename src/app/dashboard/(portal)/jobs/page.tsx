import clsx from "clsx";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { AddJobForm, SaveButton, StatusSelect } from "@/components/jobs/controls";
import { RoleInput } from "@/components/profile-form";
import { BandIcon, ScoreDial } from "@/components/ui/charts";
import { LoadingNote } from "@/components/ui/loading-note";
import { SubmitButton } from "@/components/ui/submit-button";
import { ButtonLink, Chip, Empty, PageHead, Panel, inputStyle } from "@/components/ui/primitives";
import { ago, plural } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/job-status";
import { requireUser } from "@/server/auth/session";
import { AppError } from "@/server/services/errors";
import { findJobs, JOB_STATUSES, listJobs } from "@/server/services/jobs";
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
  const [profile, tracked] = await Promise.all([getProfile(user.id), listJobs(user.id)]);
  const searched = params.q !== undefined;
  const query = (one(params.q) ?? profile.targetRole ?? "").slice(0, 80);
  const country = searched ? one(params.country)?.trim().slice(0, 60) || null : profile.country;
  const remoteOnly = searched ? one(params.remote) === "on" : profile.remoteOnly;

  return (
    <>
      <PageHead art="jobs" title="Jobs">Live listings sorted by how well you fit, and a tracker for the ones you go after.</PageHead>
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
          <Form action="/dashboard/jobs" key={`${query}|${country}|${remoteOnly}`} className="mb-6 grid items-end gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-[1.6fr_1fr_auto_auto] sm:p-5">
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
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" name="remote" defaultChecked={remoteOnly} className="size-5 accent-dado" />
              Remote only
            </label>
            <SubmitButton busy="Searching">Search</SubmitButton>
          </Form>
          {query ? (
            <Suspense key={`results|${query}|${country}|${remoteOnly}`} fallback={<LoadingNote>Reading the job feeds. The first search for a role takes a few seconds.</LoadingNote>}>
              <Results userId={user.id} query={query} country={country} remoteOnly={remoteOnly} />
            </Suspense>
          ) : (
            <Empty title="Type a role to search for" />
          )}
        </>
      )}
    </>
  );
}

function elsewhere(query: string, country: string | null) {
  const q = encodeURIComponent(query);
  const l = encodeURIComponent(country ?? "");
  return [
    ["LinkedIn", `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${l}`],
    ["Indeed", `https://www.indeed.com/jobs?q=${q}&l=${l}`],
    ...(country?.toLowerCase() === "india" ? [["Naukri", `https://www.naukri.com/${query.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-jobs`]] : []),
  ];
}

async function Results({ userId, query, country, remoteOnly }: { userId: string; query: string; country: string | null; remoteOnly: boolean }) {
  let found;
  try {
    found = await findJobs(userId, { query, country, remoteOnly });
  } catch (err) {
    if (err instanceof AppError) return <Empty title="Search is paused">{err.message}</Empty>;
    throw err;
  }
  const down = found.sources.filter((s) => !s.ok).map((s) => SOURCES[s.source]?.label ?? s.source);
  const links = (
    <p className="text-sm text-soft">
      Search the same words on{" "}
      {elsewhere(query, country).map(([name, url], i) => (
        <span key={name}>
          {i > 0 && ", "}
          <a href={url} target="_blank" rel="noreferrer" className="prose-link">
            {name}
          </a>
        </span>
      ))}
      , then add what you find here.
    </p>
  );
  return (
    <div>
      {down.length > 0 && (
        <p className="mb-4 rounded-md bg-warn-wash px-4 py-3 text-sm">
          {down.join(" and ")} didn&rsquo;t answer{found.listings.length ? ", so some jobs are missing." : "."} It will be tried again in a few minutes.
        </p>
      )}
      {found.listings.length === 0 ? (
        <Empty title="No live listings match">
          <p className="mb-2">These feeds are mostly remote and tech roles. Try a broader title, or clear the country.</p>
          {links}
        </Empty>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold">{plural(found.listings.length, "listing")}, best fit first</p>
            {links}
          </div>
          {found.listings[0].score === null && (
            <p className="mb-4 text-sm">
              <Link href="/dashboard/resume" className="prose-link">
                Add your resume
              </Link>{" "}
              to see how well you fit each one.
            </p>
          )}
          <ul className="divide-y divide-line rounded-lg border border-line/70 bg-surface shadow-panel">
            {found.listings.map((l) => (
              <li key={l.id} className="grid gap-x-5 gap-y-3 p-5 sm:grid-cols-[5rem_1fr_auto]">
                <div className="flex items-center gap-3 sm:block sm:text-center">
                  {l.score !== null && (
                    <>
                      <ScoreDial score={l.score} label="Fit" tone={l.score >= 75 ? "good" : l.score >= 40 ? "warn" : "bad"} className="size-16 sm:mx-auto" />
                      <p className="flex items-center gap-1 text-xs text-soft sm:mt-0.5 sm:justify-center">
                        <BandIcon score={l.score >= 75 ? 90 : l.score >= 40 ? 60 : 20} className="size-3.5" />
                        <span className="sm:leading-tight">{l.verdict}</span>
                      </p>
                    </>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-[1.0625rem] [font-stretch:104%]">{l.title}</h3>
                  <p className="mt-0.5 text-sm text-soft">{[l.company, l.location || (l.remote ? "Remote" : ""), l.salary, l.postedAt && `posted ${ago(l.postedAt)}`].filter(Boolean).join(", ")}</p>
                  {(l.matched.length > 0 || l.missing.length > 0) && (
                    <p className="mt-2 text-sm">
                      {l.matched.length > 0 && <span>You have {l.matched.join(", ")}. </span>}
                      {l.missing.length > 0 && <span className="text-soft">Asks for {l.missing.join(", ")}.</span>}
                    </p>
                  )}
                  <details className="mt-2 text-sm">
                    <summary className="w-fit font-semibold text-link">Description</summary>
                    <p className="mt-2 max-w-[75ch] whitespace-pre-line text-soft [overflow-wrap:anywhere]">
                      {l.description}
                      {l.description.length >= 2400 && "…"}
                    </p>
                  </details>
                </div>
                <div className="flex items-start gap-2 sm:flex-col sm:items-end">
                  <SaveButton id={l.id} saved={l.saved} />
                  <a href={l.url} target="_blank" rel="noreferrer nofollow" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-link hover:underline">
                    View on {SOURCES[l.source]?.label ?? l.source} <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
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
