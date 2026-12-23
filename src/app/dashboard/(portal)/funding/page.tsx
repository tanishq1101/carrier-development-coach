import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { Empty, PageHead, inputStyle } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/submit-button";
import { day, plural } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { CHECKED, KINDS, SITUATIONS, SUPPORT_COUNTRIES, supportFor, type Scheme } from "@/server/engines/support";
import { getProfile } from "@/server/services/profile";

export const metadata: Metadata = { title: "Funding" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const label = "mb-1.5 block text-sm font-semibold";

export default async function FundingPage({ searchParams }: PageProps<"/dashboard/funding">) {
  const user = await requireUser();
  const [params, profile] = await Promise.all([searchParams, getProfile(user.id)]);
  const asked = one(params.country) ?? profile.country;
  const country = SUPPORT_COUNTRIES.find((c) => c.toLowerCase() === asked?.toLowerCase()) ?? null;
  const situation = SITUATIONS.find((s) => s.id === one(params.for))?.id ?? null;
  const schemes = supportFor(country, situation);

  return (
    <>
      <PageHead title="Funding">Official schemes that pay you while you train, cover a course, or help you start up. Each one links to the page that decides.</PageHead>
      <Form action="/dashboard/funding" key={`${country}|${situation}`} className="mb-6 grid items-end gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-[1fr_1.4fr_auto] sm:p-5">
        <div>
          <label htmlFor="country" className={label}>
            Country
          </label>
          <select id="country" name="country" defaultValue={country ?? ""} required className={inputStyle}>
            <option value="" disabled>
              Choose a country
            </option>
            {SUPPORT_COUNTRIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="for" className={label}>
            What describes you
          </label>
          <select id="for" name="for" defaultValue={situation ?? ""} className={inputStyle}>
            <option value="">Show everything</option>
            {SITUATIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton busy="Finding">Show schemes</SubmitButton>
      </Form>

      {!country ? (
        <Empty title={asked ? `Nothing listed for ${asked} yet` : "Choose a country to start"}>
          We only list schemes we have read on an official page. So far that covers {SUPPORT_COUNTRIES.slice(0, -1).join(", ")} and {SUPPORT_COUNTRIES.at(-1)}. Elsewhere, start with your public employment service. It costs nothing to ask.
        </Empty>
      ) : !schemes.length ? (
        <Empty title={`Nothing in ${country} matches that`}>Choose &ldquo;Show everything&rdquo; to see the full list for {country}.</Empty>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm">
            <p className="font-semibold">
              {plural(schemes.length, "scheme")} in {country}
            </p>
            <p className="text-soft">Read on official pages on {day(CHECKED)}. Rules and amounts change, so confirm before you rely on one.</p>
          </div>
          <ul className="grid gap-5">
            {schemes.map((s) => (
              <SchemeCard key={s.id} s={s} />
            ))}
          </ul>
          <p className="mt-6 max-w-[72ch] rounded-lg bg-warn-wash px-5 py-4 text-sm">
            <span className="font-semibold">Apply only through the official links.</span> If someone offers to get you into a scheme for a fee, or asks for your bank PIN or a one-time code, stop.
          </p>
        </>
      )}
    </>
  );
}

function SchemeCard({ s }: { s: Scheme }) {
  return (
    <li className="grid overflow-hidden rounded-lg border border-line/70 bg-surface shadow-panel lg:grid-cols-[1fr_21rem]">
      <div className="p-5 sm:p-6">
        <p className="text-sm text-soft">
          {KINDS[s.kind]}
          {s.area && `, ${s.area} only`}
        </p>
        <h2 className="mt-1 text-[1.25rem]">{s.name}</h2>
        <p className="mt-3 max-w-[62ch] text-[1.125rem] leading-relaxed">{s.gives}</p>
        {s.careful && <p className="mt-4 max-w-[62ch] border-l-[3px] border-brass pl-3.5 text-sm text-soft">{s.careful}</p>}
      </div>
      <div className="flex flex-col border-t border-line bg-sunk/60 p-5 text-sm sm:p-6 lg:border-l lg:border-t-0">
        <h3 className="text-sm [font-stretch:100%]">Who can have it</h3>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 marker:text-brass">
          {s.who.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm [font-stretch:100%]">First step</h3>
        <p className="mt-1.5">{s.start}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5">
          <a href={s.url} target="_blank" rel="noreferrer" className="pressable inline-flex min-h-10 items-center gap-2 rounded-md bg-dado px-4 font-semibold text-on-dado hover:bg-dado-deep">
            Official site <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          {s.source && (
            <a href={s.source} target="_blank" rel="noreferrer" className="prose-link">
              Where we read this
            </a>
          )}
        </div>
      </div>
    </li>
  );
}
