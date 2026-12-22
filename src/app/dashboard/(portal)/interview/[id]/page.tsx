import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BandIcon, Meter } from "@/components/ui/charts";
import { ButtonLink, Empty, PageHead, Panel } from "@/components/ui/primitives";
import { SourceNote } from "@/components/ui/source-note";
import { day } from "@/lib/format";
import { DIMENSIONS, NOT_COVERED, type Dimension } from "@/lib/interview-labels";
import { requireUser } from "@/server/auth/session";
import { INTEGRITY_EVENTS, PERSONAS, type IntegrityType, type PersonaId } from "@/server/engines/interview";
import { AppError } from "@/server/services/errors";
import { getInterviewReport } from "@/server/services/interview";

export const metadata: Metadata = { title: "Interview report" };

export default async function ReportPage({ params }: PageProps<"/dashboard/interview/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const row = await getInterviewReport(user.id, id).catch((err) => {
    if (err instanceof AppError) notFound();
    throw err;
  });
  if (row.status === "active") redirect(`/dashboard/interview/${id}/room`);
  const r = row.report;
  if (!r)
    return (
      <Empty title="This interview wasn't finished" action={<ButtonLink href="/dashboard/interview">Set up another</ButtonLink>}>
        A newer one replaced it, so there is no report.
      </Empty>
    );
  const start = row.questions.find((q) => q.askedAt)?.askedAt ?? row.createdAt;
  const into = (at: Date) => {
    const s = Math.max(0, Math.round((at.getTime() - start.getTime()) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  return (
    <>
      <Link href="/dashboard/interview" className="prose-link text-sm">
        All interviews
      </Link>
      <div className="mt-3" />
      <PageHead title={`${row.role}${row.company ? ` at ${row.company}` : ""}`} action={<ButtonLink href="/dashboard/plan">See what went into your plan</ButtonLink>}>
        {row.secure ? "Secure" : "Practice"} interview, {day(row.completedAt ?? row.createdAt)}.
      </PageHead>
      <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-6">
          <Panel>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="display tabular text-[4.5rem]">
                {r.score}
                <span className="text-[1.25rem] font-normal tracking-normal text-soft"> / 100</span>
              </p>
              <p className="flex items-center gap-2 font-semibold">
                <BandIcon score={r.score} className="size-5" />
                {r.verdict}
              </p>
            </div>
            <p className="mt-4">{r.summary}</p>
            <ul className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2">
              {(Object.entries(r.dimensions) as [Dimension, number][]).map(([k, v]) => (
                <li key={k}>
                  <p className="flex justify-between text-sm">
                    <span className="font-medium">{DIMENSIONS[k]}</span>
                    <span className="tabular">{Math.round(v * 10) / 10} of 10</span>
                  </p>
                  <Meter value={v} max={10} label={DIMENSIONS[k]} className="mt-1.5" />
                </li>
              ))}
            </ul>
            <div className="mt-5">
              <SourceNote by={r.by} />
            </div>
          </Panel>
          <Panel title="Question by question">
            <ol className="divide-y divide-line">
              {row.questions.map((q) => (
                <li key={q.id} className="py-5 first:pt-0 last:pb-0">
                  <details>
                    <summary className="grid list-none grid-cols-[1fr_auto] gap-4 [&::-webkit-details-marker]:hidden">
                      <span>
                        <span className="block text-sm text-soft">
                          {PERSONAS[q.persona as PersonaId]?.name}
                          {q.late && ", answered late"}
                        </span>
                        <span className="block font-semibold">{q.prompt}</span>
                        <span className="mt-1 block text-sm font-semibold text-link">Your answer and notes</span>
                      </span>
                      <span className="tabular flex items-center gap-1.5 self-start font-semibold">
                        <BandIcon score={q.score?.score ?? 0} />
                        {q.score?.score ?? 0}
                      </span>
                    </summary>
                    <div className="mt-4 grid gap-3 text-sm">
                      <p className={`whitespace-pre-wrap rounded-md bg-sunk px-4 py-3 [overflow-wrap:anywhere] ${q.kind === "code" ? "font-mono" : ""}`}>{q.answer?.trim() || "No answer"}</p>
                      {q.score?.good && <p>{q.score.good}</p>}
                      {q.score && <p className="font-semibold">{q.score.fix}</p>}
                      {q.score && q.score.covered.length > 0 && <p className="text-soft">Covered: {q.score.covered.join("; ")}.</p>}
                      {q.score && q.score.missed.length > 0 && !q.score.fix.startsWith(NOT_COVERED) && <p className="text-soft">Not covered: {q.score.missed.join("; ")}.</p>}
                      <p className="border-l-2 border-brass pl-3">{q.rubric.outline}</p>
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
        <div className="grid gap-6">
          {r.fixes.length > 0 && (
            <Panel title="Fix these first">
              <ol className="list-decimal space-y-2.5 pl-5 text-sm marker:font-semibold marker:text-link">
                {r.fixes.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ol>
            </Panel>
          )}
          {row.secure && (
            <Panel title="Conditions" note="What the browser could see. It can't tell who was in the room or what was on another device.">
              <p className="flex items-center gap-2 font-semibold">
                <BandIcon score={row.integrityScore ?? 0} />
                <span className="tabular">{row.integrityScore} out of 100</span>
              </p>
              {row.events.length ? (
                <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto text-sm">
                  {row.events.map((e) => (
                    <li key={e.id} className="flex justify-between gap-4">
                      <span>{INTEGRITY_EVENTS[e.type as IntegrityType]?.label ?? e.type}</span>
                      <span className="tabular text-soft">{into(e.at)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-soft">Nothing was recorded. You stayed in the window the whole way.</p>
              )}
            </Panel>
          )}
          {Object.keys(r.skills).length > 0 && (
            <Panel title="Skills tested" note="These feed your next skill check.">
              <ul className="space-y-2 text-sm">
                {Object.entries(r.skills).map(([s, v]) => (
                  <li key={s} className="flex justify-between gap-4">
                    <span>{s}</span>
                    <span className="tabular font-semibold">{v}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="A question to ask them">
            <p className="text-sm">{r.askThem}</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
