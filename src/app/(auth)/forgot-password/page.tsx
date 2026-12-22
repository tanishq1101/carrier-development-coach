import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ForgotForm } from "@/components/auth/forms";
import { emailEnabled } from "@/server/services/email";

export const metadata: Metadata = { title: "Reset your password" };
export const dynamic = "force-dynamic";

export default function Page() {
  if (!emailEnabled()) notFound();
  return <ForgotForm />;
}
