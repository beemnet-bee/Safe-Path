import fs from "node:fs";
import path from "node:path";

/**
 * Minimal .env loader (no external dependency).
 * Used by local scripts and the dev server only.
 * In production (Vercel) environment variables are injected by the platform.
 *
 * Values in .env OVERRIDE any pre-existing process environment variables:
 * this guarantees the project uses its own configured database/secret values
 * even when the surrounding shell exports unrelated variables of the same
 * name (e.g. an unrelated DATABASE_URL from another tool).
 */
export function loadEnvFile(explicitPath?: string): void {
  if (process.env.DOTENV_LOADED === "1") return;
  const candidates = [
    explicitPath,
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../.env"),
  ].filter(Boolean) as string[];

  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      // Support inline comments outside quotes for unquoted values.
      if (!(value.startsWith('"') && value.endsWith('"')) && !(value.startsWith("'") && value.endsWith("'"))) {
        const hash = value.indexOf(" #");
        if (hash !== -1) value = value.slice(0, hash).trim();
      }
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key) process.env[key] = value;
    }
    process.env.DOTENV_LOADED = "1";
    return;
  }
}

export const isProduction = process.env.NODE_ENV === "production";

export function requiredEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(
      `Missing required environment variable ${name}. Configure it in your deployment environment (see .env.example).`
    );
  }
  return v;
}

export function optionalEnv(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() !== "" ? v : undefined;
}

/** JWT secret. In development falls back to a stable local secret. */
export function getJwtSecret(): string {
  const v = optionalEnv("JWT_SECRET");
  if (v) return v;
  if (isProduction) {
    throw new Error(
      "JWT_SECRET is required in production. Generate one with: openssl rand -hex 32"
    );
  }
  return "safepath-dev-only-jwt-secret-change-me";
}

/** Local embedded dev database URL (used only when DATABASE_URL is not set). */
export const LOCAL_DEV_DATABASE_URL =
  "postgresql://safepath:safepath@127.0.0.1:5433/safepath";
