import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/forms";
import { socialProviders } from "@/server/auth";
import { currentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Create your account" };

export default async function Page() {
  if (await currentUser()) redirect("/dashboard");
  return <SignUpForm next="/dashboard" social={socialProviders} />;
}
