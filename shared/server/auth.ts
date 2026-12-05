import { SignJWT, jwtVerify } from "jose";
import { getJwtSecret } from "../env";
import { HttpError, getCookies, type ApiRequest } from "./http";

/**
 * JWT authentication. The token is issued by /api/auth/login and accepted via:
 *  - Authorization: Bearer <token> header (used by the Android app), or
 *  - HttpOnly sp_token cookie (same-origin web app).
 */

const encoder = new TextEncoder();
const alg = "HS256";

export type AuthRole = "org" | "admin";

export interface AuthPayload {
  sub: string; // organization_users.id or administrators.id
  role: AuthRole;
  orgId?: string;
  email: string;
  name: string;
}

function key(): Uint8Array {
  return encoder.encode(getJwtSecret());
}

export async function signAuthToken(payload: AuthPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg })
    .setIssuedAt()
    .setIssuer("safepath-ethiopia")
    .setExpirationTime("7d")
    .sign(key());
}

export async function verifyAuthToken(token: string): Promise<AuthPayload> {
  const { payload } = await jwtVerify(token, key(), { issuer: "safepath-ethiopia" });
  return payload as unknown as AuthPayload;
}

export function extractToken(req: ApiRequest): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  const cookies = getCookies(req);
  return cookies.sp_token ?? null;
}

export async function getAuth(req: ApiRequest): Promise<AuthPayload | null> {
  const token = extractToken(req);
  if (!token) return null;
  try {
    return await verifyAuthToken(token);
  } catch {
    return null;
  }
}

/** Type guard: organization account with a guaranteed orgId. */
export function isOrgAuth(a: AuthPayload | null | undefined): a is AuthPayload & { orgId: string } {
  return Boolean(a && a.role === "org" && a.orgId);
}

export async function requireAuth(req: ApiRequest): Promise<AuthPayload> {
  const auth = await getAuth(req);
  if (!auth) throw new HttpError(401, "Authentication required");
  return auth;
}

export async function requireOrg(req: ApiRequest): Promise<AuthPayload & { orgId: string }> {
  const auth = await requireAuth(req);
  if (auth.role !== "org" || !auth.orgId) throw new HttpError(403, "Organization account required");
  return auth as AuthPayload & { orgId: string };
}

export async function requireAdmin(req: ApiRequest): Promise<AuthPayload> {
  const auth = await requireAuth(req);
  if (auth.role !== "admin") throw new HttpError(403, "Administrator access required");
  return auth;
}
