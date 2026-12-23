import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/landing/site-header";
import { brand } from "@/lib/brand";

export const metadata: Metadata = { title: "Your data" };

const SECTIONS: [string, ReactNode][] = [
  ["What is stored", "Your name, email and a hashed password. The text of each resume you add and its results. The original file is read once and not kept. Your skills, plan, tracked jobs, cover letters, interview answers and scores, and your chat with the coach."],
  ["What leaves this site", "If the site's owner has connected an AI model, the text needed for a request goes to that provider: your resume for a review, your answers for interview marking, your results for the coach. Job searches send the role and country you search for to the job feeds. What a provider may do with that text depends on its plan: Google, for example, may use text sent on Gemini's free plan to improve its products, but not text sent on a paid plan. Neither gets your password or account email. A resume you upload can contain your email and phone number, and that text is included when it's reviewed."],
  ["Voice and camera", "The camera preview in an interview stays in your browser. It's never recorded or uploaded. If you answer by voice, your browser turns speech into text, and some browsers send that audio to their own vendor to do it. Chrome does. Type your answer if you'd rather avoid that."],
  ["What secure interviews record", "The time and type of each event: leaving full screen, switching tabs, pasting, a second screen, the camera stopping, or a late answer. They appear in your own report. No screen contents are recorded."],
  ["What other people can see", "Nothing, unless you publish a portfolio. A published portfolio can be opened by anyone who has the link. Your email appears on it only if you switch that on, and your phone number is never on it."],
  ["Getting it out or deleting it", "Settings has a download of everything stored about you as one file, and a button that deletes your account and all of it straight away."],
];

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <h1 className="text-[clamp(2rem,1.4rem+2.4vw,3.25rem)]">How {brand.name} handles your data</h1>
        <dl className="mt-10 divide-y divide-line">
          {SECTIONS.map(([q, a]) => (
            <div key={q} className="py-6">
              <dt className="text-[1.1875rem] font-semibold">{q}</dt>
              <dd className="mt-2 text-soft">{a}</dd>
            </div>
          ))}
        </dl>
      </main>
    </>
  );
}
