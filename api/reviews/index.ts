import { and, avg, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { reviews, reviewResponses, organizations } from "@shared/db/schema";
import {
  json,
  getQuery,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth, isOrgAuth, requireOrg } from "@shared/server/auth";
import { enforceRateLimit } from "@shared/server/ratelimit";
import { reviewSchema } from "@shared/schemas";
import { sha256 } from "@shared/server/utils";
import { getClientIp } from "@shared/server/http";

/**
 * GET  /api/reviews?org=slug — published reviews + organization responses
 * GET  /api/reviews?mine=true — own reviews incl. pending/flagged (organization)
 * POST /api/reviews — submit an opinion (guests allowed; moderated before publishing)
 *
 * Anonymous public display is supported, but submissions still pass through
 * moderation and abuse controls (rate limits, fingerprint dedupe).
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const db = getDb();

    if (req.method === "GET") {
      const q = getQuery(req);

      if (q.get("mine") === "true") {
        const auth = await getAuth(req);
        if (!isOrgAuth(auth)) throw new HttpError(403, "Organization account required");
        const rows = await db
          .select()
          .from(reviews)
          .where(and(eq(reviews.orgId, auth.orgId), sql`${reviews.status} <> 'removed'`))
          .orderBy(desc(reviews.createdAt))
          .limit(100);
        const reviewIds = rows.map((r) => r.id);
        const responses = reviewIds.length
          ? await db.select().from(reviewResponses).where(eq(reviewResponses.orgId, auth.orgId))
          : [];
        const [agg] = await db
          .select({ avgRating: avg(reviews.rating), total: sql<number>`count(*)::int` })
          .from(reviews)
          .where(and(eq(reviews.orgId, auth.orgId), eq(reviews.status, "published")));
        json(res, 200, {
          reviews: rows.map((r) => ({
            ...r,
            responses: responses.filter((resp) => resp.reviewId === r.id),
          })),
          summary: {
            average: agg?.avgRating ? Math.round(Number(agg.avgRating) * 10) / 10 : null,
            published: Number(agg?.total ?? 0),
          },
        });
        return;
      }

      const orgSlug = q.get("org");
      if (!orgSlug) throw new HttpError(400, "Missing organization slug");
      const [org] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(and(eq(organizations.slug, orgSlug), isNull(organizations.deletedAt)))
        .limit(1);
      if (!org) throw new HttpError(404, "Organization not found");

      const page = Math.max(1, Number(q.get("page") ?? 1));
      const pageSize = 8;
      const where = and(eq(reviews.orgId, org.id), eq(reviews.status, "published"));
      const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(reviews).where(where);
      const rows = await db
        .select()
        .from(reviews)
        .where(where)
        .orderBy(desc(reviews.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize);
      const responses = rows.length
        ? await db.select().from(reviewResponses).where(eq(reviewResponses.orgId, org.id))
        : [];
      const [agg] = await db
        .select({ avgRating: avg(reviews.rating), total: sql<number>`count(*)::int` })
        .from(reviews)
        .where(where);

      json(res, 200, {
        reviews: rows.map((r) => ({
          id: r.id,
          displayName: r.isAnonymous ? "Anonymous" : r.displayName,
          isAnonymous: r.isAnonymous,
          rating: r.rating,
          content: r.content,
          createdAt: r.createdAt,
          responses: responses.filter((resp) => resp.reviewId === r.id),
        })),
        summary: {
          average: agg?.avgRating ? Math.round(Number(agg.avgRating) * 10) / 10 : null,
          total: Number(agg?.total ?? 0),
        },
        pagination: { page, pageSize, total: Number(total) },
      });
      return;
    }

    if (req.method === "POST") {
      enforceRateLimit(req, "review");
      const input = reviewSchema.parse(await readJsonBody(req));
      
      const [org] = await db
        .select({ id: organizations.id, status: organizations.status })
        .from(organizations)
        .where(and(eq(organizations.slug, input.orgSlug), isNull(organizations.deletedAt)))
        .limit(1);
      if (!org || (org.status !== "verified" && org.status !== "under_review")) {
        throw new HttpError(404, "Organization not found");
      }

      // Abuse control: one identical review per fingerprint per day
      const fingerprint = sha256(`${getClientIp(req)}:${org.id}:${new Date().toISOString().slice(0, 10)}`);
      const [dup] = await db
        .select({ id: reviews.id })
        .from(reviews)
        .where(and(eq(reviews.ipHash, fingerprint)))
        .limit(1);
      if (dup) throw new HttpError(429, "You already submitted feedback for this organization today");

      const displayName = input.isAnonymous ? null : (input.displayName || "Guest").slice(0, 80);
      const [row] = await db
        .insert(reviews)
        .values({
          orgId: org.id,
          displayName,
          isAnonymous: input.isAnonymous,
          rating: input.rating,
          content: input.content.trim(),
          status: "pending",
          ipHash: fingerprint,
        })
        .returning();

      json(res, 201, {
        review: { id: row.id, status: row.status },
        message: "Thank you. Your opinion was submitted and appears after moderation.",
      });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
