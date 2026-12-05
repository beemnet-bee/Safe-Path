import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizationUsers, organizations, administrators } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  setAuthCookie,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { enforceRateLimit } from "@shared/server/ratelimit";
import { signAuthToken } from "@shared/server/auth";
import { loginSchema } from "@shared/schemas";

/**
 * POST /api/auth/login — organization representatives and administrators.
 * Returns a JWT (also set as an HttpOnly cookie) plus the caller's context.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    enforceRateLimit(req, "auth");

    const input = loginSchema.parse(await readJsonBody(req));
    const email = input.email.toLowerCase().trim();
    const db = getDb();

    // Administrators first
    const [admin] = await db.select().from(administrators).where(eq(administrators.email, email)).limit(1);
    if (admin) {
      const ok = await bcrypt.compare(input.password, admin.passwordHash);
      if (!ok) throw new HttpError(401, "Incorrect email or password");
      await db.update(administrators).set({ lastLoginAt: new Date() }).where(eq(administrators.id, admin.id));
      const token = await signAuthToken({
        sub: admin.id,
        role: "admin",
        email: admin.email,
        name: admin.fullName,
      });
      setAuthCookie(res, token);
      json(res, 200, {
        token,
        account: { role: "admin", id: admin.id, name: admin.fullName, email: admin.email },
      });
      return;
    }

    // Organization users
    const [user] = await db.select().from(organizationUsers).where(eq(organizationUsers.email, email)).limit(1);
    if (!user) throw new HttpError(401, "Incorrect email or password");
    const ok = await bcrypt.compare(input.password, user.passwordHash);
    if (!ok) throw new HttpError(401, "Incorrect email or password");

    const [org] = await db.select().from(organizations).where(eq(organizations.id, user.orgId)).limit(1);
    if (!org || org.deletedAt) throw new HttpError(403, "This organization account is deactivated");

    await db.update(organizationUsers).set({ lastLoginAt: new Date() }).where(eq(organizationUsers.id, user.id));

    const token = await signAuthToken({
      sub: user.id,
      role: "org",
      orgId: user.orgId,
      email: user.email,
      name: user.fullName,
    });
    setAuthCookie(res, token);

    json(res, 200, {
      token,
      account: {
        role: "org",
        id: user.id,
        name: user.fullName,
        email: user.email,
        emailVerified: user.emailVerified,
        organization: {
          id: org.id,
          slug: org.slug,
          name: org.name,
          status: org.status,
          verifiedAt: org.verifiedAt?.toISOString() ?? null,
          rejectionReason: org.status === "rejected" ? org.rejectionReason : null,
        },
      },
    });
  })(req, res);
}
