/**
 * Local development API runner.
 *
 * Runs the SAME serverless function files from api/ on a plain Node server so
 * that `npm run dev` provides the full stack (frontend + backend + database)
 * with one command. Vite proxies /api/* here. In production Vercel runs the
 * identical files as serverless functions — there is no separate backend.
 *
 * If DATABASE_URL is not configured, an embedded real PostgreSQL instance is
 * started automatically (data stored under ./data), migrations are applied
 * and clearly-labeled demonstration data is seeded.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

// ── environment ────────────────────────────────────────────────────────────
process.chdir(projectRoot);
const { loadEnvFile, LOCAL_DEV_DATABASE_URL } = await import("@shared/env");
loadEnvFile();

let usingEmbedded = false;

const { isPostgresUrl } = await import("./db-url.mts");
if (!isPostgresUrl(process.env.DATABASE_URL)) {
  // Start the embedded PostgreSQL dev database.
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const dataDir = path.join(projectRoot, "data/pg");
  fs.mkdirSync(dataDir, { recursive: true });
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "safepath",
    password: "safepath",
    port: 5433,
    persistent: true,
  });
  const dataDirReady = fs.existsSync(path.join(dataDir, "PG_VERSION"));
  try {
    if (!dataDirReady) {
      console.log("[dev] initialising embedded PostgreSQL (first run)…");
      await pg.initialise();
    }
    await pg.start();
  } catch (err) {
    console.error("[dev] embedded postgres failed to start:", (err as Error).message);
    process.exit(1);
  }
  try {
    await pg.createDatabase("safepath");
  } catch {
    /* database already exists */
  }
  process.env.DATABASE_URL = LOCAL_DEV_DATABASE_URL;
  usingEmbedded = true;
  const shutdown = async () => {
    try {
      await pg.stop();
    } catch {
      /* ignore */
    }
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  console.log("[dev] embedded PostgreSQL running on 127.0.0.1:5433 (data in ./data/pg)");
}

// ── migrations + seed on first boot ────────────────────────────────────────
const { runMigrations } = await import("./migrate-core.mts");
const { seedIfEmpty } = await import("./seed.mts");
await runMigrations();
await seedIfEmpty();

// ── route manifest (static routes win over dynamic, like Vercel) ───────────
type Handler = { default: (req: http.IncomingMessage, res: http.ServerResponse) => Promise<void> };
interface RouteDef {
  method: string | "ANY";
  pattern: string; // /api/organizations/:slug
  handler: Handler["default"];
}

const routes: RouteDef[] = [];
async function register(method: string, pattern: string, importPath: string): Promise<void> {
  const mod = (await import(importPath)) as Handler;
  routes.push({ method, pattern, handler: mod.default });
}

const API = "api";
await Promise.all([
  register("GET", "/api/health", `../${API}/health.ts`),
  register("GET", "/api/categories", `../${API}/categories.ts`),
  register("GET", "/api/locations", `../${API}/locations.ts`),
  register("POST", "/api/auth/register", `../${API}/auth/register.ts`),
  register("POST", "/api/auth/login", `../${API}/auth/login.ts`),
  register("POST", "/api/auth/logout", `../${API}/auth/logout.ts`),
  register("GET", "/api/auth/me", `../${API}/auth/me.ts`),
  register("POST", "/api/auth/verify-email", `../${API}/auth/verify-email.ts`),
  register("GET", "/api/organizations", `../${API}/organizations/index.ts`),
  register("ANY", "/api/organizations/mine", `../${API}/organizations/mine.ts`),
  register("GET", "/api/organizations/:slug", `../${API}/organizations/[slug].ts`),
  register("GET", "/api/posts", `../${API}/posts/index.ts`),
  register("POST", "/api/posts", `../${API}/posts/index.ts`),
  register("ANY", "/api/posts/:id", `../${API}/posts/[id].ts`),
  register("GET", "/api/announcements", `../${API}/announcements/index.ts`),
  register("POST", "/api/announcements", `../${API}/announcements/index.ts`),
  register("ANY", "/api/announcements/:id", `../${API}/announcements/[id].ts`),
  register("GET", "/api/events", `../${API}/events/index.ts`),
  register("POST", "/api/events", `../${API}/events/index.ts`),
  register("ANY", "/api/events/:id", `../${API}/events/[id].ts`),
  register("POST", "/api/events/:id/media", `../${API}/events/[id]/media.ts`),
  register("DELETE", "/api/events/:id/media/:mediaId", `../${API}/events/[id]/media/[mediaId].ts`),
  register("GET", "/api/awareness", `../${API}/awareness/index.ts`),
  register("POST", "/api/awareness", `../${API}/awareness/index.ts`),
  register("ANY", "/api/awareness/:slug", `../${API}/awareness/[slug].ts`),
  register("GET", "/api/reviews", `../${API}/reviews/index.ts`),
  register("POST", "/api/reviews", `../${API}/reviews/index.ts`),
  register("POST", "/api/reviews/:id/responses", `../${API}/reviews/[id]/responses.ts`),
  register("POST", "/api/reviews/:id/report", `../${API}/reviews/[id]/report.ts`),
  register("GET", "/api/search", `../${API}/search/index.ts`),
  register("GET", "/api/search/suggestions", `../${API}/search/suggestions.ts`),
  register("GET", "/api/emergency/contacts", `../${API}/emergency/contacts.ts`),
  register("GET", "/api/emergency/police", `../${API}/emergency/police.ts`),
  register("GET", "/api/emergency/geocode", `../${API}/emergency/geocode.ts`),
  register("POST", "/api/ai", `../${API}/ai/index.ts`),
  register("POST", "/api/uploads", `../${API}/uploads/index.ts`),
  register("GET", "/api/uploads/:id", `../${API}/uploads/[id].ts`),
  register("GET", "/api/admin/overview", `../${API}/admin/overview.ts`),
  register("GET", "/api/admin/organizations", `../${API}/admin/organizations.ts`),
  register("POST", "/api/admin/organizations/:id/verify", `../${API}/admin/organizations/[id]/verify.ts`),
  register("GET", "/api/admin/moderate", `../${API}/admin/moderate.ts`),
  register("POST", "/api/admin/moderate", `../${API}/admin/moderate.ts`),
  register("GET", "/api/admin/reports", `../${API}/admin/reports.ts`),
  register("POST", "/api/admin/reports/:id/resolve", `../${API}/admin/reports/[id]/resolve.ts`),
  register("ANY", "/api/admin/emergency", `../${API}/admin/emergency.ts`),
]);

function match(method: string, pathname: string): { handler: Handler["default"]; params: Record<string, string> } | null {
  const segments = pathname.split("/").filter(Boolean);
  for (const route of routes) {
    if (route.method !== "ANY" && route.method !== method) continue;
    const patternSegments = route.pattern.split("/").filter(Boolean);
    if (segments.length !== patternSegments.length) continue;
    const params: Record<string, string> = {};
    let matched = true;
    for (let i = 0; i < segments.length; i++) {
      const seg = patternSegments[i];
      if (seg.startsWith(":")) params[seg.slice(1)] = decodeURIComponent(segments[i]);
      else if (seg !== segments[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { handler: route.handler, params };
  }
  return null;
}

// ── request shim: give handlers the @vercel/node-like surface ──────────────
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const found = match(req.method ?? "GET", url.pathname);
  if (!found) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: `No API route: ${req.method} ${url.pathname}` }));
    return;
  }
  (req as unknown as { __params: Record<string, string> }).__params = found.params;
  (req as unknown as { query: Record<string, string> }).query = Object.fromEntries(url.searchParams);
  // Parse cookies
  const cookieHeader = req.headers.cookie;
  const cookies: Record<string, string> = {};
  if (cookieHeader) {
    for (const part of cookieHeader.split(";")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      cookies[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  (req as unknown as { cookies: Record<string, string> }).cookies = cookies;

  // Pre-parse JSON bodies (mirrors @vercel/node behaviour)
  if (["POST", "PATCH", "PUT", "DELETE"].includes(req.method ?? "")) {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size <= 5_000_000) chunks.push(c);
    });
    req.on("end", async () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (raw) {
        try {
          (req as unknown as { body: unknown }).body = JSON.parse(raw);
        } catch {
          (req as unknown as { body: unknown }).body = undefined;
        }
      }
      try {
        await found.handler(req, res);
      } catch (err) {
        console.error("[dev] handler crash:", err);
        if (!res.writableEnded) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: "Internal server error" }));
        }
      }
    });
    req.on("error", () => {
      if (!res.writableEnded) res.end();
    });
    return;
  }

  try {
    await found.handler(req, res);
  } catch (err) {
    console.error("[dev] handler crash:", err);
    if (!res.writableEnded) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: "Internal server error" }));
    }
  }
});

const PORT = Number(process.env.DEV_API_PORT ?? 8787);
server.listen(PORT, "127.0.0.1", () => {
  console.log(`[dev] SafePath API running on http://127.0.0.1:${PORT} (same handler files deploy to Vercel)`);
  if (usingEmbedded) console.log("[dev] tip: demonstration data is seeded automatically on first run");
});
