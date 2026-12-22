import type { Metadata } from "next";
import { headers } from "next/headers";
import { draftPortfolio } from "./actions";
import { PortfolioEditor } from "@/components/portfolio/editor";
import { ActButton } from "@/components/ui/act-button";
import { ButtonLink, Empty, PageHead } from "@/components/ui/primitives";
import { requireUser } from "@/server/auth/session";
import { env } from "@/server/env";
import { getPortfolio } from "@/server/services/portfolio";
import { latestResume } from "@/server/services/resume";

export const metadata: Metadata = { title: "Portfolio" };

export default async function PortfolioPage() {
  const user = await requireUser();
  const [row, resume, h] = await Promise.all([getPortfolio(user.id), latestResume(user.id), headers()]);
  const origin = env.APP_URL?.replace(/\/$/, "") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  return (
    <>
      <PageHead title="Portfolio">A public page built from your resume, for the link at the top of your applications.</PageHead>
      {row ? (
        <PortfolioEditor initial={row.content} slug={row.slug} published={row.published} origin={origin} />
      ) : resume ? (
        <Empty
          title="Build a page from your resume"
          action={
            <ActButton action={draftPortfolio} busy="Building" done="Draft ready">
              Build my page
            </ActButton>
          }
        >
          It starts private. Your phone number is left out, and your email stays hidden unless you switch it on.
        </Empty>
      ) : (
        <Empty title="Add your resume first" action={<ButtonLink href="/dashboard/resume">Add resume</ButtonLink>}>
          The page is built from it.
        </Empty>
      )}
    </>
  );
}
