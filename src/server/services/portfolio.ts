import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../db";
import { draftPortfolio } from "../engines/portfolio";
import { slugify } from "../engines/text";
import { AppError } from "./errors";
import { getProfile } from "./profile";
import { latestResume } from "./resume";

const t = schema.portfolio;
const line = (n: number) => z.string().trim().max(n);
const webLink = line(300).refine((v) => /^https?:\/\/\S+\.\S+$/i.test(v), "Links should start with https://");
const entry = z.object({ title: line(120), org: line(120), when: line(60).nullable(), points: z.array(line(400)).max(6) });

export const portfolioInput = z.object({
  name: line(80).min(1, "Add your name."),
  headline: line(120),
  about: line(1200),
  location: line(80).nullable(),
  email: line(160).nullable(),
  showEmail: z.boolean(),
  links: z.array(z.object({ label: line(40).min(1), url: webLink })).max(8),
  skills: z.array(line(60)).max(30),
  projects: z.array(entry).max(10),
  experience: z.array(entry).max(10),
  education: z.array(z.object({ degree: line(200), school: line(200), year: z.number().int().nullable() })).max(6),
});

const RESERVED = new Set(["admin", "api", "new", "edit", "settings", "help", "about", "support"]);

export async function getPortfolio(userId: string) {
  const db = await getDb();
  return db.query.portfolio.findFirst({ where: eq(t.userId, userId) });
}

export async function draftFromResume(user: { id: string; name: string }) {
  const [resume, profile, existing] = await Promise.all([latestResume(user.id), getProfile(user.id), getPortfolio(user.id)]);
  if (!resume) throw new AppError("Add your resume first and I'll draft a portfolio from it.");
  const content = draftPortfolio(resume.parsed, user.name, profile.targetRole);
  const db = await getDb();
  if (existing) {
    await db.update(t).set({ content }).where(eq(t.userId, user.id));
    return;
  }
  // The random tail stops anyone from finding portfolios by guessing names.
  const slug = `${slugify(content.name) || "portfolio"}-${crypto.randomUUID().slice(0, 6)}`;
  await db.insert(t).values({ userId: user.id, slug, content }).onConflictDoNothing();
}

export async function savePortfolio(userId: string, content: z.infer<typeof portfolioInput>) {
  const db = await getDb();
  const rows = await db.update(t).set({ content }).where(eq(t.userId, userId)).returning({ id: t.userId });
  if (!rows.length) throw new AppError("Create a draft first.", 404);
}

export async function setSlug(userId: string, raw: string) {
  const slug = slugify(raw);
  if (slug.length < 3 || RESERVED.has(slug)) throw new AppError("Choose an address with at least three letters or numbers.");
  const db = await getDb();
  const taken = await db.query.portfolio.findFirst({ columns: { userId: true }, where: and(eq(t.slug, slug), ne(t.userId, userId)) });
  if (taken) throw new AppError("That address is taken. Try adding your field, such as -design.");
  await db.update(t).set({ slug }).where(eq(t.userId, userId));
  return slug;
}

export async function setPublished(userId: string, published: boolean) {
  const db = await getDb();
  await db.update(t).set({ published }).where(eq(t.userId, userId));
}

/** For the public page. Private fields are removed here, before anything reaches a component. */
export async function publicPortfolio(slug: string) {
  const db = await getDb();
  const row = await db.query.portfolio.findFirst({ where: and(eq(t.slug, slug), eq(t.published, true)) });
  if (!row) return null;
  const { showEmail, email, ...content } = row.content;
  return { ...content, email: showEmail ? email : null };
}
