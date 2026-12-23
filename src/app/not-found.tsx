import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { ButtonLink } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto min-h-[60dvh] max-w-3xl px-5 py-24 sm:px-8">
        <h1 className="display text-[clamp(2.5rem,1.4rem+4vw,4.5rem)]">This step isn&rsquo;t here.</h1>
        <p className="mt-5 max-w-[48ch] text-soft">The page was moved or deleted, or the link has a typo.</p>
        <div className="mt-8 flex gap-3">
          <ButtonLink href="/dashboard">Open your overview</ButtonLink>
          <ButtonLink href="/" tone="plain">
            Home
          </ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
