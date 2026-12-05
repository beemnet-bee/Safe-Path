import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Server-only database client.
 *
 * - Production (Neon): uses the Neon serverless HTTP driver — ideal for
 *   Vercel serverless functions, no persistent TCP connections.
 * - Local development: uses node-postgres against any standard PostgreSQL
 *   URL (the embedded dev database, Docker, etc.). This is real PostgreSQL,
 *   not a mock.
 *
 * NEVER import this module from frontend code. It reads DATABASE_URL /
 * DATABASE_URL_POOLED from server-side environment variables only.
 */

export type Db = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __safepathDb?: Db };

function isNeonUrl(url: string): boolean {
  return /neon\.(tech|build|dev)|neon\.dbs|pooler\.[^/]*neon/i.test(url);
}

function createDb(): Db {
  const direct = process.env.DATABASE_URL || "";
  const pooled = process.env.DATABASE_URL_POOLED || "";
  const url = direct || "";

  if (!/^postgres(ql)?:\/\//i.test(url.trim())) {
    throw new Error(
      "DATABASE_URL must be a PostgreSQL connection string. Set it in your environment (see .env.example). " +
        "For local development, `npm run dev` starts an embedded PostgreSQL automatically."
    );
  }

  if (isNeonUrl(url)) {
    // Neon serverless driver over HTTP — per-query requests, serverless friendly.
    // The query-builder API is identical to node-postgres, so the instance is
    // typed uniformly for the rest of the codebase.
    const neonUrl = pooled || url;
    const client = neon(neonUrl);
    return drizzleNeon(client, { schema }) as unknown as Db;
  }

  // Standard PostgreSQL wire protocol (local dev database).
  const pool = new Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 30_000,
    ssl: /sslmode=require/.test(url) ? { rejectUnauthorized: false } : undefined,
  });
  return drizzlePg(pool, { schema });
}

export function getDb(): Db {
  if (!globalForDb.__safepathDb) {
    globalForDb.__safepathDb = createDb();
  }
  return globalForDb.__safepathDb;
}

export { schema };
