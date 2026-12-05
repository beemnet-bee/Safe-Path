import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizations } from "@shared/db/schema";
import { json, HttpError, route, type ApiRequest, type ApiResponse } from "@shared/server/http";
import { toOrgProfile } from "@shared/server/present";

/**
 * GET /api/organizations/[slug] — public organization profile.
 * Only verified and under-review organizations are publicly visible.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    const slug = String((req as unknown as { __params?: Record<string, string> }).__params?.slug ?? "");
    if (!slug) throw new HttpError(400, "Missing organization slug");

    const db = getDb();
    const [org] = await db
      .select()
      .from(organizations)
      .where(and(eq(organizations.slug, slug), isNull(organizations.deletedAt)))
      .limit(1);

    if (!org) throw new HttpError(404, "Organization not found");
    if (org.status !== "verified" && org.status !== "under_review") {
      throw new HttpError(404, "Organization not found");
    }

    json(res, 200, { organization: await toOrgProfile(org) });
  })(req, res);
}
