import { eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizationUsers, organizations } from "@shared/db/schema";
import { json, HttpError, route, type ApiRequest, type ApiResponse } from "@shared/server/http";
import { getAuth } from "@shared/server/auth";

/** GET /api/auth/me — current account context (organization or administrator). */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const auth = await getAuth(req);
    if (!auth) throw new HttpError(401, "Not signed in");
    const db = getDb();

    if (auth.role === "admin") {
      json(res, 200, {
        role: "admin",
        account: { role: "admin", id: auth.sub, name: auth.name, email: auth.email },
      });
      return;
    }

    const [user] = await db.select().from(organizationUsers).where(eq(organizationUsers.id, auth.sub)).limit(1);
    if (!user) throw new HttpError(401, "Account no longer exists");
    const [org] = await db.select().from(organizations).where(eq(organizations.id, user.orgId)).limit(1);
    if (!org || org.deletedAt) throw new HttpError(403, "Organization deactivated");

    json(res, 200, {
      role: "org",
      account: {
        role: "org",
        id: user.id,
        name: user.fullName,
        email: user.email,
        emailVerified: user.emailVerified,
        position: user.position,
        organization: {
          id: org.id,
          slug: org.slug,
          name: org.name,
          status: org.status,
          verifiedAt: org.verifiedAt?.toISOString() ?? null,
          rejectionReason: org.status === "rejected" ? org.rejectionReason : null,
          categorySlug: org.categorySlug,
          description: org.description,
          region: org.region,
          city: org.city,
          address: org.address,
          phone: org.phone,
          website: org.website,
          logoUrl: org.logoUrl,
          coverUrl: org.coverUrl,
        },
      },
    });
  })(req, res);
}
