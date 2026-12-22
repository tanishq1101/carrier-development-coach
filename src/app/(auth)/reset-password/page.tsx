import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default async function Page({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  if (typeof token === "string") return <ResetForm token={token} />;
  return (
    <>
      <h1 className="mb-3 text-[1.875rem]">This link has expired</h1>
      <p className="text-soft">
        Reset links work once and for one hour.{" "}
        <Link href="/forgot-password" className="prose-link">
          Ask for a new link
        </Link>
      </p>
    </>
  );
}
