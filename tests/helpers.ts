import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { vi } from "vitest";
import { schema, setDbForTests, type Db } from "@/server/db";
import { forgetBoards } from "@/server/services/boards";

let shared: Promise<Db> | undefined;

/** One database per test file, emptied before each test. Starting Postgres every time is the slow part. */
export async function freshDb() {
  shared ??= (async () => {
    const db = drizzle(new PGlite(), { schema });
    await migrate(db, { migrationsFolder: "drizzle" });
    setDbForTests(db as unknown as Db);
    return db as unknown as Db;
  })();
  const db = await shared;
  await db.execute(sql`truncate "user", listing, feed_state, rate_limit, verification cascade`);
  return db;
}

export async function addUser(db: Db, name: string) {
  const id = `user-${name.toLowerCase()}`;
  await db.insert(schema.user).values({ id, name, email: `${id}@example.com` });
  return { id, name };
}

const job = (n: number, title: string, description: string) => ({
  guid: `https://example.com/jobs/${n}`, title, companyName: `Company ${n}`, applicationLink: `https://example.com/apply/${n}`,
  locationRestrictions: ["India"], description, minSalary: 1000, maxSalary: 2000, currency: "USD", salaryPeriod: "monthly", pubDate: Math.floor(Date.now() / 1000) - 3 * 86400,
});

/** Stands in for the job feeds. Pass "down" to make every feed fail. */
export function fakeFeeds(mode: "up" | "down" = "up") {
  const calls: string[] = [];
  forgetBoards();
  vi.stubGlobal("fetch", async (input: string | URL) => {
    const url = String(input);
    calls.push(url);
    if (mode === "down") return new Response("no", { status: 503 });
    if (url.includes("himalayas")) {
      const page = new URL(url).searchParams.get("page");
      const jobs = page === "1"
        ? [
            job(1, "Frontend Developer", "<h3>Requirements</h3><ul><li>3+ years of experience</li><li>React, TypeScript, GraphQL</li><li>Unit testing</li></ul>"),
            job(2, "Backend Developer", "<h3>Requirements</h3><ul><li>Kafka, Kubernetes, PostgreSQL, Docker, Redis</li></ul>"),
            { ...job(3, "Bad link", "x"), applicationLink: "javascript:alert(1)", guid: "javascript:alert(1)" },
          ]
        : Array.from({ length: 9 }, (_, i) => job(100 + Number(page) * 10 + i, "Frontend Engineer", "<p>Requirements</p><li>React, CSS, TypeScript</li>"));
      return Response.json({ jobs });
    }
    if (url.endsWith("/boards/groww/jobs"))
      return Response.json({
        jobs: [
          { id: 1, title: "Frontend Developer", location: { name: "Bengaluru-VTP" }, absolute_url: "https://example.com/groww/1", first_published: new Date().toISOString() },
          { id: 2, title: "Frontend Developer", location: { name: "Berlin, Germany" }, absolute_url: "https://example.com/groww/2" },
          { id: 3, title: "Senior Frontend Developer", location: { name: "Pune" }, absolute_url: "https://example.com/groww/3" },
          { id: 4, title: "Chartered Accountant", location: { name: "Mumbai" }, absolute_url: "https://example.com/groww/4" },
        ],
      });
    if (/\/boards\/groww\/jobs\/\d$/.test(url))
      return Response.json({ content: "&lt;p&gt;You will build the investing app that millions of people open every day.&lt;/p&gt;&lt;h3&gt;Requirements&lt;/h3&gt;&lt;ul&gt;&lt;li&gt;React and CSS&lt;/li&gt;&lt;/ul&gt;" });
    return Response.json({ jobs: [], data: [] });
  });
  return calls;
}
