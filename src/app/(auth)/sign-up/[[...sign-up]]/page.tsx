import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FormLoading } from "@/components/auth/loading";
import { currentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Create your account" };

export default async function Page() {
  if (await currentUser()) redirect("/dashboard");
  return (
    <>
      <SignUp path="/sign-up" fallback={<FormLoading label="Opening sign-up" />} />
      <p className="mt-5 max-w-[25rem] text-sm text-soft">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="prose-link">
          terms
        </Link>
        . The{" "}
        <Link href="/privacy" className="prose-link">
          privacy policy
        </Link>{" "}
        says what is stored and who sees it.
      </p>
    </>
  );
}
