import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PortfolioView } from "@/components/portfolio/view";
import { brand } from "@/lib/brand";
import { databaseReady } from "@/server/db";
import { publicPortfolio } from "@/server/services/portfolio";

const load = cache(async (slug: string) => (databaseReady ? publicPortfolio(slug) : null));

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const c = await load((await params).slug);
  if (!c) return { title: "Not found", robots: { index: false } };
  return { title: { absolute: `${c.name}${c.headline ? `, ${c.headline}` : ""}` }, description: c.about.slice(0, 160) || undefined };
}

export default async function PublicPortfolio({ params }: PageProps<"/p/[slug]">) {
  const content = await load((await params).slug);
  if (!content) notFound();
  return (
    <>
      <main id="main">
        <PortfolioView content={content} />
      </main>
      <footer className="mx-auto max-w-4xl px-5 pb-10 text-sm text-soft sm:px-8">Made with {brand.name}</footer>
    </>
  );
}
