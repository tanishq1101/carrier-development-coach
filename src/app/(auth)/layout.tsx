import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import stairs from "@/assets/stairs-tall.webp";
import { AuthProvider } from "@/components/auth/provider";
import { Logo } from "@/components/stair-glyph";
import { ThemeToggle } from "@/components/theme";
import { brand } from "@/lib/brand";
import { signInReady } from "@/server/auth/ready";
import { databaseReady } from "@/server/db";

/** The form on the plain wall, the staircase beside it. */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  await connection(); // the database can be connected after the build
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="grid grid-rows-[auto_1fr]">
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-[1.25rem] font-bold tracking-tight [font-stretch:118%]">
            <Logo className="size-8 text-dado dark:text-on-dado-soft" />
            {brand.name}
          </Link>
          <ThemeToggle className="grid size-11 place-items-center rounded-md hover:bg-sunk" />
        </header>
        <main id="main" className="grid place-items-center px-5 pb-16 pt-6 sm:px-8">
          <div className="w-full max-w-md">{databaseReady && signInReady ? <AuthProvider>{children}</AuthProvider> : <NotOpenYet />}</div>
        </main>
      </div>
      <div className="relative border-l-[3px] border-brass bg-banner max-lg:hidden" aria-hidden="true">
        <div className="sticky top-0 h-dvh">
          <Image src={stairs} alt="" fill unoptimized priority className="object-cover" />
        </div>
      </div>
    </div>
  );
}

function NotOpenYet() {
  return (
    <>
      <h1 className="text-[1.875rem]">Accounts aren&rsquo;t open yet</h1>
      <p className="mt-3 text-soft">{databaseReady ? "This site isn't connected to its sign-in service yet." : "This site doesn't have its database connected, so there is nowhere to save an account."}</p>
      <p className="mt-3 text-soft">
        If you run this site, set {databaseReady ? <><code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code></> : <code>DATABASE_URL</code>} in your hosting settings and redeploy.
      </p>
      <Link href="/" className="mt-6 inline-block font-semibold underline underline-offset-4">
        Back to the home page
      </Link>
    </>
  );
}
