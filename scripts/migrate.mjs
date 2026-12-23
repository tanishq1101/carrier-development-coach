// Applies /drizzle migrations to DATABASE_URL. Safe to run on every deploy.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

// A direct connection when there is one: migrations take a lock, which poolers can lose.
const url = [process.env.DATABASE_URL_UNPOOLED, process.env.DATABASE_URL, process.env.POSTGRES_URL].find((v) => v?.trim());
if (!url) {
  console.error("No database is connected. On Vercel: open the project, choose Storage, add Neon, then redeploy. Elsewhere: set DATABASE_URL.");
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  console.log("Migrations applied.");
} finally {
  await pool.end();
}
