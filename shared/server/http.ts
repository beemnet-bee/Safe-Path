import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Request/response helpers shared by every API function.
 *
 * Handlers receive the raw Node req/res objects — on Vercel these are the
 * @vercel/node enhanced objects (req.query, req.cookies, req.body are set by
 * the platform); locally the dev runner sets the same properties. These
 * helpers therefore behave identically in both environments.
 */

export interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string>;
  body?: unknown;
}

export interface ApiResponse extends ServerResponse {}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

/* ─────────────────────────── responses ─────────────────────────── */

export function json(res: ApiResponse, status: number, data: unknown): void {
  if (res.writableEnded) return;
  const body = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
}

export function noContent(res: ApiResponse): void {
  res.statusCode = 204;
  res.end();
}

/* ─────────────────────────── CORS ─────────────────────────── */

function allowedOrigins(): string[] {
  return (
    process.env.ALLOWED_ORIGINS?.split(",")
      .map((o) => o.trim())
      .filter(Boolean) ?? ["https://localhost", "capacitor://localhost"]
  );
}

export function applyCors(req: ApiRequest, res: ApiResponse): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  const ok = allowedOrigins().includes(origin);
  if (ok) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  return ok;
}

/** Handle an OPTIONS preflight. Returns true when the request is fully handled. */
export function handlePreflight(req: ApiRequest, res: ApiResponse): boolean {
  if (req.method === "OPTIONS") {
    applyCors(req, res);
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

/* ─────────────────────────── input ─────────────────────────── */

export function getQuery(req: ApiRequest): URLSearchParams {
  const flat: Record<string, string> = {};
  if (req.query) {
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === "string") flat[k] = v;
      else if (Array.isArray(v) && v.length) flat[k] = String(v[0]);
    }
    return new URLSearchParams(flat);
  }
  return new URLSearchParams(new URL(req.url ?? "/", "http://localhost").search);
}

export function getPathParam(req: ApiRequest, name: string): string {
  const q = getQuery(req);
  const fromQuery = q.get(name);
  if (fromQuery) return fromQuery;
  // Vercel attaches dynamic params to req.query; local runner does the same.
  const v = (req as unknown as Record<string, Record<string, string>>)[`__params`];
  return v?.[name] ?? "";
}

export async function readJsonBody<T = unknown>(req: ApiRequest, maxBytes = 4_500_000): Promise<T> {
  // @vercel/node (and the local runner) already parse JSON bodies.
  if (req.body !== undefined) return req.body as T;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > maxBytes) throw new HttpError(413, "Request body too large");
    chunks.push(chunk as Buffer);
  }
  if (!chunks.length) return {} as T;
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as T;
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
}

export function getCookies(req: ApiRequest): Record<string, string> {
  if (req.cookies) return req.cookies;
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (header) {
    for (const part of header.split(";")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

export function setAuthCookie(res: ApiResponse, token: string): void {
  const secure = process.env.NODE_ENV === "production" ? " Secure;" : "";
  res.setHeader(
    "Set-Cookie",
    `sp_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax;${secure} Max-Age=${7 * 24 * 3600}`
  );
}

export function clearAuthCookie(res: ApiResponse): void {
  const secure = process.env.NODE_ENV === "production" ? " Secure;" : "";
  res.setHeader("Set-Cookie", `sp_token=; Path=/; HttpOnly; SameSite=Lax;${secure} Max-Age=0`);
}

export function getClientIp(req: ApiRequest): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length) return fwd.split(",")[0].trim();
  return req.socket.remoteAddress ?? "0.0.0.0";
}

/** Wrap a handler with JSON error handling and CORS. */
type Handler = (req: ApiRequest, res: ApiResponse) => Promise<void>;

export function route(handler: Handler): Handler {
  return async (req, res) => {
    try {
      applyCors(req, res);
      await handler(req, res);
    } catch (err) {
      if (err instanceof HttpError) {
        json(res, err.status, { error: err.message, details: err.details ?? null });
      } else if (err instanceof Error && err.name === "ZodError") {
        // Validation errors — expose a clean 400 with field details.
        const z = err as Error & { issues?: { path: (string | number)[]; message: string }[] };
        json(res, 400, {
          error: z.issues?.[0]?.message ?? "Invalid input",
          details: z.issues?.map((i) => ({ path: i.path.join("."), message: i.message })),
        });
      } else {
        console.error("[api] unhandled error:", err);
        json(res, 500, { error: "Internal server error" });
      }
    }
  };
}
