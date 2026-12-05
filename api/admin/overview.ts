import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import {
  organizations,
  posts,
  announcements,
  events,
  awarenessArticles,
  reviews,
  userReports,
  organizationLicenses,
} from "@shared/db/schema";
import { json, HttpError, route, type ApiRequest, type ApiResponse } from "@shared/server/http";
import { requireAdmin } from "@shared/server/auth";

/** GET /api/admin/overview — platform activity summary for administrators. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    await requireAdmin(req);
    const db = getDb();

    const [[orgs], [postsCount], [annCount], [eventsCount], [articlesCount], [pendingReviews], [openReports], [pendingLicenses]] =
      await Promise.all([
        db.select({ n: sql<number>`count(*)::int` }).from(organizations).where(isNull(organizations.deletedAt)),
        db.select({ n: sql<number>`count(*)::int` }).from(posts).where(isNull(posts.deletedAt)),
        db.select({ n: sql<number>`count(*)::int` }).from(announcements).where(isNull(announcements.deletedAt)),
        db.select({ n: sql<number>`count(*)::int` }).from(events).where(isNull(events.deletedAt)),
        db.select({ n: sql<number>`count(*)::int` }).from(awarenessArticles).where(isNull(awarenessArticles.deletedAt)),
        db.select({ n: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.status, "pending")),
        db.select({ n: sql<number>`count(*)::int` }).from(userReports).where(eq(userReports.status, "open")),
        db.select({ n: sql<number>`count(*)::int` }).from(organizationLicenses).where(eq(organizationLicenses.status, "submitted")),
      ]);

    const byStatus = await db
      .select({ status: organizations.status, n: sql<number>`count(*)::int` })
      .from(organizations)
      .where(isNull(organizations.deletedAt))
      .groupBy(organizations.status);

    json(res, 200, {
      totals: {
        organizations: Number(orgs.n),
        posts: Number(postsCount.n),
        announcements: Number(annCount.n),
        events: Number(eventsCount.n),
        articles: Number(articlesCount.n),
        pendingReviews: Number(pendingReviews.n),
        openReports: Number(openReports.n),
        pendingLicenses: Number(pendingLicenses.n),
      },
      organizationsByStatus: byStatus,
    });
    void count;
    void and;
    void desc;
  })(req, res);
}
