import Link from "next/link";
import { Logo } from "@/components/stair-glyph";
import { ThemeToggle } from "@/components/theme";
import { ButtonLink } from "@/components/ui/primitives";
import { brand } from "@/lib/brand";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 bg-dado text-on-dado">
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-5 sm:px-8 lg:px-12">
        <Link href="/" className="mr-auto flex items-center gap-2.5 text-[1.25rem] font-bold tracking-tight [font-stretch:118%]">
          <Logo className="size-8" />
          {brand.name}
        </Link>
        <ThemeToggle className="grid size-11 place-items-center rounded-md hover:bg-dado-deep" />
        <Link href="/sign-in" className="grid min-h-11 place-items-center whitespace-nowrap rounded-md px-3 text-sm font-semibold hover:bg-dado-deep">
          Sign in
        </Link>
        <ButtonLink href="/sign-up" tone="brass" className="max-sm:hidden">
          Create account
        </ButtonLink>
      </div>
      <div className="h-[3px] bg-brass" />
    </header>
  );
}
