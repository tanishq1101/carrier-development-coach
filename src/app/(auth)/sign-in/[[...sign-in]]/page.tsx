import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormLoading } from "@/components/auth/loading";
import { safeNext } from "@/lib/safe-next";
import { currentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: PageProps<"/sign-in/[[...sign-in]]">) {
  const to = safeNext((await searchParams).next);
  if (await currentUser()) redirect(to);
  return <SignIn path="/sign-in" fallbackRedirectUrl={to} signUpFallbackRedirectUrl={to} fallback={<FormLoading label="Opening sign-in" />} />;
}
