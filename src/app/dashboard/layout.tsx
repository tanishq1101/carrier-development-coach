import { AuthProvider } from "@/components/auth/provider";

/** Clerk's script keeps the session fresh, so it covers the interview room as well as the tabs. */
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return <AuthProvider>{children}</AuthProvider>;
}
