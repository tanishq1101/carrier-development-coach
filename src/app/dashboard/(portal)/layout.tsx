import type { Metadata } from "next";
import { PortalShell } from "@/components/portal/shell";
import { requireUser } from "@/server/auth/session";
import { currentCycle } from "@/server/services/cycle";

export const metadata: Metadata = { robots: { index: false } };

export default async function PortalLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireUser();
  const cycle = await currentCycle(user.id);
  return (
    <PortalShell user={{ name: user.name, contact: user.email ?? user.phone }} cycle={{ number: cycle.number, stages: cycle.view.stages }}>
      {children}
    </PortalShell>
  );
}
