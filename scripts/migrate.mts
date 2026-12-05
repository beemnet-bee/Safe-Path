/**
 * CLI: `npm run db:migrate` — apply Drizzle migrations to DATABASE_URL
 * (or to the embedded dev database if DATABASE_URL is unset).
 */
import { loadEnvFile } from "@shared/env";
import { LOCAL_DEV_DATABASE_URL } from "@shared/env";
import { isPostgresUrl } from "./db-url.mts";

loadEnvFile();
if (!isPostgresUrl(process.env.DATABASE_URL)) {
  console.log("[db] No PostgreSQL DATABASE_URL — using embedded local dev database");
  process.env.DATABASE_URL = LOCAL_DEV_DATABASE_URL;
}

const { runMigrations } = await import("./migrate-core.mts");
runMigrations()
  .then(() => {
    console.log("[db] migrations applied successfully");
    process.exit(0);
  })
  .catch((err) => {
    console.error("[db] migration failed:", err);
    process.exit(1);
  });
