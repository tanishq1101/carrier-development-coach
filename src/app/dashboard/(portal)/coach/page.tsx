import type { Metadata } from "next";
import { CoachChat } from "@/components/coach/chat";
import { ClearChat } from "@/components/coach/clear-chat";
import { PageHead } from "@/components/ui/primitives";
import { aiEnabled } from "@/server/ai";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Coach" };

export default async function CoachPage() {
  await requireUser();
  return (
    <>
      <PageHead title="Coach" action={<ClearChat />}>
        It has read your resume, skill check, plan, jobs and last interview. The same conversation opens beside every other tab.
        {!aiEnabled() && " No AI model is connected yet, so it answers from built-in rules and says so when it can't."}
      </PageHead>
      <CoachChat tab="coach" className="h-[calc(100dvh-19rem)] min-h-[28rem] rounded-lg border border-line/70 bg-surface shadow-panel" />
    </>
  );
}
