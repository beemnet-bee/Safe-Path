import { eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizationUsers } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { verifyEmailSchema } from "@shared/schemas";

/**
 * POST /api/auth/verify-email — confirm an organization account email using
 * the token produced at registration (emailed by a provider in production).
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const { token } = verifyEmailSchema.parse(await readJsonBody(req));
    const db = getDb();

    const [user] = await db
      .select()
      .from(organizationUsers)
      .where(eq(organizationUsers.emailToken, token))
      .limit(1);
    if (!user || !user.emailTokenExpires || user.emailTokenExpires < new Date()) {
      throw new HttpError(400, "This verification link is invalid or has expired");
    }

    await db
      .update(organizationUsers)
      .set({ emailVerified: true, emailToken: null, emailTokenExpires: null, updatedAt: new Date() })
      .where(eq(organizationUsers.id, user.id));

    json(res, 200, { ok: true, email: user.email, message: "Email verified. Thank you!" });
  })(req, res);
}
