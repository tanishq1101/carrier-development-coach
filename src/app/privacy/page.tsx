import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/landing/legal-page";
import { REPORT_URL, brand } from "@/lib/brand";
import { aiProvider } from "@/server/ai";
import { emailEnabled } from "@/server/services/email";
import { SOURCES } from "@/server/services/listings";

export const metadata: Metadata = { title: "Privacy policy", description: `What ${brand.name} stores about you, who else sees it, and how to get it out or delete it.` };

export default function Page() {
  const model = aiProvider()?.label;
  const feeds = Object.values(SOURCES).map((s) => s.label);
  const sections: LegalSection[] = [
    {
      id: "stored",
      title: "What is stored",
      body: (
        <>
          <ul>
            <li>
              <strong>Your account.</strong> Name, email, and your password in a scrambled form that can&rsquo;t be turned back into the password. If you sign in through Google or GitHub, the name, email and picture they send, and the access they grant for signing in.
            </li>
            <li>
              <strong>Your resume.</strong> The text of each one you add and its results. The file itself is read once and not kept. That text usually includes your contact details and work history.
            </li>
            <li>
              <strong>What you do here.</strong> Target role, country and hours a week. Skill checks, plan, tracked jobs, notes, cover letters, interview answers and scores, messages with the coach, your portfolio, and your review if you write one.
            </li>
            <li>
              <strong>Sign-in records.</strong> For each session, when it started, your IP address and your browser&rsquo;s name and version. Your IP address is also used to count sign-in attempts, so nobody can guess passwords at speed.
            </li>
          </ul>
          <p>Please leave out anything you don&rsquo;t need on a resume, such as ID numbers, your date of birth or health details.</p>
        </>
      ),
    },
    {
      id: "why",
      title: "Why it is stored",
      body: <p>To score your resume, build your plan, match jobs, run interviews and keep you signed in. It isn&rsquo;t sold, and it isn&rsquo;t used for advertising.</p>,
    },
    {
      id: "others",
      title: "Who else handles it",
      body: (
        <ul>
          <li>
            <strong>Hosting.</strong> The site runs on Vercel and its data sits in a hosted Postgres database. Both process it so the site can work, and Vercel keeps short-term technical logs of requests.
          </li>
          <li>
            <strong>{model ? `The AI model, ${model}.` : "An AI model, when one is connected."}</strong> It gets the text a request needs: your resume for a review, your answers for marking, your results and question for the coach. A resume can contain your email and phone number, and they go with it. Your password is never sent. What a provider may do with the text depends on its plan. Google, for example, may use text sent on Gemini&rsquo;s free plan to improve its products, but not text sent on a paid plan.
          </li>
          <li>
            <strong>Job feeds.</strong> {feeds.slice(0, -1).join(", ")} and {feeds.at(-1)}, where switched on, get the role and country you search for. They don&rsquo;t get your name or your resume.
          </li>
          {emailEnabled() && (
            <li>
              <strong>Email.</strong> Resend delivers password reset messages, so it gets your name and address when you ask for one.
            </li>
          )}
        </ul>
      ),
    },
    {
      id: "interviews",
      title: "Camera, voice and secure interviews",
      body: (
        <>
          <p>The camera preview stays in your browser. It is never recorded or uploaded.</p>
          <p>If you answer by voice, your browser turns the speech into text, and some browsers send the audio to their own maker to do it. Chrome does. Type your answer if you&rsquo;d rather avoid that.</p>
          <p>A secure interview records the time and type of each event: leaving full screen, switching tabs, pasting, a second screen, the camera stopping, or a late answer. They appear in your own report. Nothing on your screen is captured.</p>
        </>
      ),
    },
    {
      id: "public",
      title: "What other people can see",
      body: (
        <>
          <p>Nothing, unless you choose one of these:</p>
          <ul>
            <li>
              <strong>A published portfolio</strong> can be opened by anyone with the link. Your email shows only if you switch it on. There is no field for your phone number.
            </li>
            <li>
              <strong>A review</strong> goes on the home page if it&rsquo;s approved, with the name and line you typed next to it. Withdraw it in Settings and it comes down.
            </li>
          </ul>
          <p>The person who runs this site has access to the database and could read what is in it. They read reviews in order to approve them.</p>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies and browser storage",
      body: (
        <>
          <p>One cookie keeps you signed in. It lasts up to 14 days after your last visit and goes when you sign out. Signing in through Google or GitHub sets another for the few minutes that takes.</p>
          <p>Your browser also remembers whether you chose light or dark, and holds an unfinished interview answer until you hand it in. There are no analytics, advertising or tracking cookies.</p>
        </>
      ),
    },
    {
      id: "keeping",
      title: "How long it is kept, and how to delete it",
      body: (
        <>
          <p>
            Your data stays until you delete it. <Link href="/dashboard/settings" className="prose-link">Settings</Link> has a download of everything stored about you as one file, and a button that deletes the account and all of it from the live database straight away. Backups the database provider keeps can hold a copy for a limited time after that.
          </p>
          <p>You can also delete single resumes, tasks, jobs, interviews and the coach conversation.</p>
        </>
      ),
    },
    {
      id: "rights",
      title: "Your rights",
      body: <p>Depending on where you live, the law may let you see, correct, move or delete your data, or object to how it&rsquo;s used. The download, edit and delete controls cover most of that without asking anyone. For anything else, get in touch. You can also complain to your country&rsquo;s data protection authority.</p>,
    },
    {
      id: "contact",
      title: "Changes and contact",
      body: (
        <>
          <p>If this policy changes, the date at the top changes with it.</p>
          <p>
            Questions and problems go to the{" "}
            <a href={REPORT_URL} target="_blank" rel="noreferrer" className="prose-link">
              project&rsquo;s issue page on GitHub
            </a>
            . Anyone can read what is posted there, so don&rsquo;t include your resume or personal details.
          </p>
        </>
      ),
    },
  ];
  return <LegalPage title="Privacy policy" updated="23 December 2026" summary={<p>We store what you give us so the app can work on it. {model ? `Resume text and answers are sent to ${model} for feedback.` : "If an AI model is connected, resume text and answers are sent to it for feedback."} Nothing is sold or shown to other users unless you publish it, and you can download or delete all of it yourself.</p>} sections={sections} />;
}
