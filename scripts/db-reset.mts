/**
 * CLI: `npm run db:reset` — DANGEROUS. Drops every table, enum and view in the
 * public schema of DATABASE_URL (plus the Drizzle migration journal) so that
 * `npm run db:migrate` + `npm run db:seed` can rebuild from scratch.
 *
 * Used when the target database contains leftover objects from an older,
 * incompatible schema iteration. Production databases should never be reset
 * this way — use migrations instead.
 */
import { loadEnvFile } from "@shared/env";
import { isPostgresUrl } from "./db-url.mts";

loadEnvFile();
const url = process.env.DATABASE_URL || "";
if (!isPostgresUrl(url)) {
  console.error("[db:reset] DATABASE_URL is not a PostgreSQL connection string — refusing to reset.");
  process.exit(1);
}

const { neon } = await import("@neondatabase/serverless");
const client = neon(url);

await client`
  DO $$
  DECLARE r RECORD;
  BEGIN
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
      EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;
    FOR r IN (SELECT viewname FROM pg_views WHERE schemaname = 'public') LOOP
      EXECUTE 'DROP VIEW IF EXISTS public.' || quote_ident(r.viewname) || ' CASCADE';
    END LOOP;
    FOR r IN (
      SELECT t.typname FROM pg_type t
      JOIN pg_namespace n ON t.typnamespace = n.oid
      WHERE n.nspname = 'public' AND t.typtype = 'e'
    ) LOOP
      EXECUTE 'DROP TYPE IF EXISTS public.' || quote_ident(r.typname) || ' CASCADE';
    END LOOP;
  END $$;
`;
await client`DROP SCHEMA IF EXISTS drizzle CASCADE`;

const remaining = await client`
  SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'public'
`;
console.log(`[db:reset] public schema cleared (${remaining[0].n} tables remain)`);
process.exit(0);
