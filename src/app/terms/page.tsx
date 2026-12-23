import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/landing/legal-page";
import { REPORT_URL, brand } from "@/lib/brand";

export const metadata: Metadata = { title: "Terms and conditions", description: `The rules for using ${brand.name}.` };

const SECTIONS: LegalSection[] = [
  {
    id: "agreement",
    title: "Who this is between",
    body: (
      <p>
        These terms are between you and the person who runs this site, called &ldquo;we&rdquo; below. By creating an account you agree to them. If you don&rsquo;t agree, please don&rsquo;t use {brand.name}.
      </p>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <ul>
        <li>You must be at least 16, or the age your country requires to agree to this yourself if that&rsquo;s higher.</li>
        <li>Use an email address or phone number that&rsquo;s yours, and keep your password and codes to yourself.</li>
        <li>One account is for one person. What happens under it is your responsibility, so change your password if you think someone else has it.</li>
      </ul>
    ),
  },
  {
    id: "content",
    title: "What you add stays yours",
    body: (
      <>
        <p>
          You own your resume, answers, letters and everything else you put in. You let us store and process it, and send what a request needs to the services named in the{" "}
          <Link href="/privacy" className="prose-link">
            privacy policy
          </Link>
          , only to run {brand.name} for you.
        </p>
        <p>Add only what you have the right to use. Don&rsquo;t upload someone else&rsquo;s resume without their permission.</p>
      </>
    ),
  },
  {
    id: "advice",
    title: "Scores and advice are estimates",
    body: (
      <>
        <p>Resume scores, skill gaps, job matches and interview marks come from rules and, when one is connected, an AI model. Both can be wrong. No score here is one an employer uses, and none of it is a promise of an interview, an offer or a salary.</p>
        <p>Check every rewrite, letter and suggestion before you use it. You&rsquo;re responsible for what you send to an employer, and it has to be true.</p>
        <p>Secure interviews are practice. They record what a browser can see and don&rsquo;t prove who took part or how.</p>
      </>
    ),
  },
  {
    id: "jobs",
    title: "Job listings",
    body: <p>Listings come from other companies&rsquo; public feeds. We don&rsquo;t write, check or endorse them, and they can be out of date or wrong. Look into an employer before you share personal details, and never pay to apply. Applying happens on their site, under their terms.</p>,
  },
  {
    id: "public",
    title: "Portfolios and reviews",
    body: (
      <>
        <p>A portfolio you publish is public to anyone with the link. You decide what&rsquo;s on it, and you can unpublish it whenever you like.</p>
        <p>By sending a review you let us show it on the home page with the name you gave. It has to be your own honest experience. We may choose not to show one, but we don&rsquo;t edit them. You can withdraw yours in Settings.</p>
      </>
    ),
  },
  {
    id: "rules",
    title: "What isn’t allowed",
    body: (
      <ul>
        <li>Breaking the law, or claiming to be someone you&rsquo;re not.</li>
        <li>Publishing anything abusive, misleading or infringing.</li>
        <li>Trying to get into other accounts, or around limits and security.</li>
        <li>Sending automated traffic, or uploading files meant to do damage.</li>
        <li>Copying listings in bulk, or reselling access.</li>
      </ul>
    ),
  },
  {
    id: "availability",
    title: "No guarantee it’s always up",
    body: (
      <>
        <p>{brand.name} is provided as it is, free of charge. It can change, break, lose data or shut down. Keep your own copy of anything important. Settings has a download for that.</p>
        <p>As far as the law allows, we aren&rsquo;t liable for losses that come from using it or not being able to, including a missed job or lost data. Nothing here limits rights the law says can&rsquo;t be limited.</p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Ending it",
    body: <p>You can delete your account in Settings at any time. We can suspend or close an account that breaks these terms or puts the site or other people at risk.</p>,
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <>
        <p>If these terms change, the date at the top changes with them. Using {brand.name} after that means you accept the new version.</p>
        <p>
          Questions and problems go to the{" "}
          <a href={REPORT_URL} target="_blank" rel="noreferrer" className="prose-link">
            project&rsquo;s issue page on GitHub
          </a>
          . Anyone can read what is posted there, so leave personal details out.
        </p>
      </>
    ),
  },
];

export default function Page() {
  return <LegalPage title="Terms and conditions" updated="23 December 2026" summary={<p>Your content stays yours. Scores and AI feedback are estimates, so check them before you rely on them. {brand.name} doesn&rsquo;t promise you a job, and you can leave with your data whenever you want.</p>} sections={SECTIONS} />;
}
