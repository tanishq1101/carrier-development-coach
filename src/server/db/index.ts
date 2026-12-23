import path from "node:path";
import { attachDatabasePool } from "@vercel/functions";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { env } from "../env";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** False on a production server with no database yet. Pages still open; sign-in explains what's missing. */
export const databaseReady = Boolean(env.DATABASE_URL) || !env.isProduction || env.ALLOW_EMBEDDED_DB;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

/**
 * One Postgres, two ways to run it:
 *  - DATABASE_URL set: any hosted Postgres (Neon, Supabase, RDS...). Run `npm run db:migrate` on deploy.
 *  - DATABASE_URL unset, development only: PGlite, which is Postgres compiled to WebAssembly,
 *    stored in .data/. Same SQL, same migrations, nothing to install.
 */
async function connect(): Promise<Db> {
  if (env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: env.DATABASE_URL, max: env.DATABASE_POOL_MAX, idleTimeoutMillis: 5000 });
    // Vercel pauses idle functions. This closes unused connections first, so they don't leak on the database.
    if (process.env.VERCEL) attachDatabasePool(pool);
    // Without a listener, a dropped idle connection would crash the process.
    pool.on("error", (err) => console.error("[db] idle client error:", err.message));
    return drizzle(pool, { schema }) as unknown as Db;
  }
  if (!databaseReady) {
    throw new Error("DATABASE_URL is not set. A production deployment needs a Postgres connection string.");
  }
  const { mkdir } = await import("node:fs/promises");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = env.EMBEDDED_DB_DIR;
  await mkdir(dir, { recursive: true });
  const db = drizzle(new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db as unknown as Db;
}

// Survives hot reloads in development; two PGlite instances on one folder would corrupt it.
const holder = globalThis as unknown as { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  holder.__db ??= connect().catch((err) => {
    holder.__db = undefined; // let the next request retry
    throw err;
  });
  return holder.__db;
}

/** Tests swap in an in-memory database. */
export function setDbForTests(db: Db) {
  holder.__db = Promise.resolve(db);
}

export { schema };
