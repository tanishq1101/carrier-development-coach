import { CheckCircle2, CircleDashed, ExternalLink, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { rematch } from "../actions";
import { CoverLetter, Notes, RemoveJob, StatusSelect } from "@/components/jobs/controls";
import { ActButton } from "@/components/ui/act-button";
import { BandIcon, Meter } from "@/components/ui/charts";
import { ButtonLink, PageHead, Panel } from "@/components/ui/primitives";
import { day } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { AppError } from "@/server/services/errors";
import { getJob, jobBias } from "@/server/services/jobs";
import { latestResume } from "@/server/services/resume";

export const metadata: Metadata = { title: "Job" };

export default async function JobPage({ params }: PageProps<"/dashboard/jobs/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const job = await getJob(user.id, id).catch((err) => {
    if (err instanceof AppError) notFound();
    throw err;
  });
  const resume = await latestResume(user.id);
  const m = job.match;
  const bias = jobBias(job);

  return (
    <>
      <Link href="/dashboard/jobs?view=tracker" className="prose-link text-sm">
        Back to tracker
      </Link>
      <div className="mt-3" />
      <PageHead title={job.title} action={<StatusSelect id={job.id} status={job.status} title={job.title} />}>
        {[job.company, job.location, job.salary, job.appliedAt ? `applied ${day(job.appliedAt)}` : `saved ${day(job.createdAt)}`].filter(Boolean).join(", ")}
      </PageHead>
      <div className="mb-6 flex flex-wrap gap-2">
        <ButtonLink href={`/dashboard/interview?job=${job.id}`}>Practise this interview</ButtonLink>
        {job.url && (
          <a href={job.url} target="_blank" rel="noreferrer nofollow" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-4 text-sm font-semibold hover:border-soft">
            Open the listing <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        )}
        <ActButton tone="quiet" action={rematch.bind(null, job.id)} busy="Comparing" done="Compared with your latest resume">
          Compare again
        </ActButton>
        <RemoveJob id={job.id} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-6">
          {m ? (
            <>
              <Panel>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <p className="display tabular text-[4rem]">
                    {m.score}
                    <span className="text-[1.25rem] font-normal tracking-normal text-soft">% fit</span>
                  </p>
                  <p className="flex items-center gap-2 font-semibold">
                    <BandIcon score={m.score >= 75 ? 90 : m.score >= 40 ? 60 : 20} className="size-5" />
                    {m.verdict}
                  </p>
                </div>
                <ul className="mt-6 grid gap-4">
                  {m.dimensions.map((d) => (
                    <li key={d.id}>
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">
                          {d.label} <span className="font-normal text-soft">counts {d.weight}%</span>
                        </span>
                        <span className="tabular font-semibold">{d.score}</span>
                      </div>
                      <Meter value={d.score} label={d.label} className="my-1.5" />
                      <p className="text-xs text-soft">{d.note}</p>
                    </li>
                  ))}
                </ul>
              </Panel>
              {m.edits.length > 0 && (
                <Panel title="Change these before you apply">
                  <ol className="list-decimal space-y-2.5 pl-5 text-sm marker:font-semibold marker:text-link">
                    {m.edits.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ol>
                </Panel>
              )}
              <Panel title="What they ask for">
                <ul className="divide-y divide-line text-sm">
                  {[...m.missing.filter((x) => x.must), ...m.matched, ...m.missing.filter((x) => !x.must)].map((x) => {
                    const have = "proof" in x;
                    return (
                      <li key={x.skill} className="grid grid-cols-[1.25rem_1fr] gap-x-3 py-3 first:pt-0 last:pb-0">
                        {have && x.proof ? <CheckCircle2 className="mt-0.5 size-5 text-good" aria-hidden="true" /> : have ? <TriangleAlert className="mt-0.5 size-5 text-warn" aria-hidden="true" /> : <CircleDashed className={`mt-0.5 size-5 ${x.must ? "text-bad" : "text-soft"}`} aria-hidden="true" />}
                        <div className="min-w-0">
                          <p>
                            <span className="font-semibold">{x.skill}</span> <span className="text-soft">{have ? (x.proof ? "Shown" : "Only listed") : x.must ? "Missing, required" : "Missing, nice to have"}</span>
                          </p>
                          <p className="text-soft">{have ? (x.proof ?? "No line on your resume shows you using it") : x.where}</p>
                        </div>
                      </li>
                    );
                  })}
                  {!m.missing.length && !m.matched.length && <li className="text-soft">The ad names no specific skills, so the score rests on your title and experience.</li>}
                </ul>
              </Panel>
            </>
          ) : (
            <Panel title="Add your resume to compare">
              <ButtonLink href="/dashboard/resume">Add resume</ButtonLink>
            </Panel>
          )}
          <Panel title="The ad">
            <p className="whitespace-pre-line text-sm text-soft [overflow-wrap:anywhere]">
              {job.description}
            </p>
          </Panel>
        </div>
        <div className="grid gap-6">
          <Panel title="Cover letter">
            <CoverLetter id={job.id} letter={job.coverLetter} by={job.coverLetterBy} canDraft={Boolean(resume)} />
          </Panel>
          {m && (m.strengths.length > 0 || m.concerns.length > 0) && (
            <Panel title="In the interview">
              {m.strengths.length > 0 && (
                <>
                  <p className="text-sm font-semibold">Lead with</p>
                  <ul className="mb-4 mt-1.5 list-disc space-y-1.5 pl-5 text-sm marker:text-brass">
                    {m.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </>
              )}
              {m.concerns.length > 0 && (
                <>
                  <p className="text-sm font-semibold">Expect to be asked about</p>
                  <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm marker:text-brass">
                    {m.concerns.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>
          )}
          {bias.flags.length > 0 && (
            <Panel title="Loaded wording in this ad" note="Small signs of how the team thinks. Useful to ask about, and no reason to rule yourself out.">
              <ul className="space-y-3 text-sm">
                {bias.flags.slice(0, 6).map((f) => (
                  <li key={f.phrase + f.index}>
                    <p className="font-semibold">&ldquo;{f.phrase}&rdquo;</p>
                    <p className="text-soft">{f.why}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Notes">
            <Notes id={job.id} value={job.notes} />
          </Panel>
        </div>
      </div>
    </>
  );
}
