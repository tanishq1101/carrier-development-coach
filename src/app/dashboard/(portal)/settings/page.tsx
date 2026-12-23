import { CheckCircle2, CircleDashed, Download } from "lucide-react";
import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { DeleteAccount, ManageAccount } from "@/components/settings/account";
import { ReviewForm } from "@/components/settings/review";
import { TestKey } from "@/components/settings/test-key";
import { PageHead, Panel } from "@/components/ui/primitives";
import { aiEnabled, aiProvider } from "@/server/ai";
import { freshUser } from "@/server/auth/session";
import { getProfile } from "@/server/services/profile";
import { latestResume } from "@/server/services/resume";
import { myReview } from "@/server/services/review";
import { testAi } from "./actions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await freshUser();
  const [profile, review, resume] = await Promise.all([getProfile(user.id), myReview(user.id), latestResume(user.id)]);
  const ai = aiEnabled();
  return (
    <>
      <PageHead title="Settings" />
      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-6">
          <Panel title="What you're aiming for" note="Everything else is judged against this. Change the role and run the skill check again.">
            <ProfileForm values={profile} />
          </Panel>
          <Panel title="AI model">
            <p className="flex items-start gap-3 text-sm">
              {ai ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-good" aria-hidden="true" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-soft" aria-hidden="true" />}
              <span>
                <span className="block font-semibold">{ai ? `Connected to ${aiProvider()?.label}` : "Not connected"}</span>
                <span className="text-soft">
                  {ai ? "Used for resume reviews, tailored questions, interview marking, cover letters and the coach. If it stops answering, the built-in versions take over." : "Everything works with built-in rules. The site's owner can turn on AI feedback by adding GEMINI_API_KEY to the server settings and redeploying."}
                </span>
              </span>
            </p>
            {ai && <TestKey action={testAi} />}
          </Panel>
          <Panel id="review" className="scroll-mt-20" title="Leave a review" note="Honest ones are the useful ones. Each is read before it goes on the home page.">
            {resume || review ? <ReviewForm key={review?.updatedAt.toISOString() ?? "new"} mine={review && { name: review.name, detail: review.detail, text: review.text, approved: review.approved }} name={user.name} role={profile.targetRole} /> : <p className="text-sm text-soft">Score a resume first. Reviews come only from people who have used it.</p>}
          </Panel>
        </div>
        <div className="grid gap-6">
          <Panel title="Account">
            <dl className="mb-5 grid gap-2 text-sm">
              <div>
                <dt className="text-soft">Name</dt>
                <dd className="font-medium">{user.name}</dd>
              </div>
              <div>
                <dt className="text-soft">Email</dt>
                <dd className="break-all font-medium">{user.email ?? "None added"}</dd>
              </div>
              {user.phone && (
                <div>
                  <dt className="text-soft">Phone</dt>
                  <dd className="font-medium">{user.phone}</dd>
                </div>
              )}
            </dl>
            <ManageAccount />
            <p className="mt-3 text-sm text-soft">Change your name, email, phone or password, link Google, and sign out other devices.</p>
          </Panel>
          <Panel title="Your data">
            <p className="mb-4 text-sm text-soft">One file with everything stored about you.</p>
            <a href="/api/account" download className="pressable inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-4 text-sm font-semibold hover:border-soft">
              <Download className="size-4" aria-hidden="true" /> Download my data
            </a>
            <div className="mt-6 border-t border-line pt-5">
              <DeleteAccount />
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
