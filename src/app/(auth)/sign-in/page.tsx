import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/forms";
import { safeNext } from "@/lib/safe-next";
import { socialProviders } from "@/server/auth";
import { currentUser } from "@/server/auth/session";
import { emailEnabled } from "@/server/services/email";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: PageProps<"/sign-in">) {
  const { next, reset } = await searchParams;
  const to = safeNext(next);
  if (await currentUser()) redirect(to);
  return <SignInForm next={to} social={socialProviders} canReset={emailEnabled()} notice={reset ? "Password changed. Sign in with the new one." : undefined} />;
}
