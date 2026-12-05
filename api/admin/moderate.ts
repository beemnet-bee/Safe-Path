import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { reviews, posts, announcements, events, awarenessArticles, moderationRecords, userReports, organizations } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireAdmin } from "@shared/server/auth";
import { moderationSchema } from "@shared/schemas";

/**
 * GET  /api/admin/moderate — moderation queue: recent content + reviews with flags.
 * POST /api/admin/moderate — hide / restore / remove content, log the action.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const auth = await requireAdmin(req);
    const db = getDb();

    if (req.method === "GET") {
      const [recentPosts, recentAnnouncements, recentEvents, recentArticles, flaggedReviews, recentModeration, openReports] =
        await Promise.all([
          db
            .select({ id: posts.id, title: posts.title, status: posts.status, createdAt: posts.createdAt, orgId: posts.orgId })
            .from(posts)
            .orderBy(desc(posts.createdAt))
            .limit(20),
          db
            .select({ id: announcements.id, title: announcements.title, status: announcements.status, createdAt: announcements.createdAt })
            .from(announcements)
            .orderBy(desc(announcements.createdAt))
            .limit(20),
          db
            .select({ id: events.id, title: events.title, status: events.status, createdAt: events.createdAt })
            .from(events)
            .orderBy(desc(events.createdAt))
            .limit(20),
          db
            .select({ id: awarenessArticles.id, title: awarenessArticles.title, status: awarenessArticles.status, createdAt: awarenessArticles.createdAt })
            .from(awarenessArticles)
            .orderBy(desc(awarenessArticles.createdAt))
            .limit(20),
          db
            .select({
              id: reviews.id,
              rating: reviews.rating,
              content: reviews.content,
              status: reviews.status,
              createdAt: reviews.createdAt,
              orgId: reviews.orgId,
              orgName: organizations.name,
            })
            .from(reviews)
            .leftJoin(organizations, eq(organizations.id, reviews.orgId))
            .orderBy(desc(reviews.createdAt))
            .limit(20),
          db.select().from(moderationRecords).orderBy(desc(moderationRecords.createdAt)).limit(20),
          db
            .select({
              id: userReports.id,
              contentType: userReports.contentType,
              contentId: userReports.contentId,
              reason: userReports.reason,
              details: userReports.details,
              status: userReports.status,
              createdAt: userReports.createdAt,
            })
            .from(userReports)
            .orderBy(desc(userReports.createdAt))
            .limit(20),
        ]);

      json(res, 200, {
        posts: recentPosts,
        announcements: recentAnnouncements,
        events: recentEvents,
        articles: recentArticles,
        reviews: flaggedReviews,
        moderationLog: recentModeration,
        reports: openReports,
      });
      return;
    }

    if (req.method === "POST") {
      const input = moderationSchema.parse(await readJsonBody(req));
      const table = {
        post: posts,
        announcement: announcements,
        event: events,
        article: awarenessArticles,
        review: reviews,
      }[input.contentType];

      const statusMap = {
        hide: input.contentType === "review" ? ("pending" as const) : ("hidden" as const),
        restore: input.contentType === "review" ? ("published" as const) : ("published" as const),
        remove: input.contentType === "review" ? ("removed" as const) : ("removed" as const),
      };
      const nextStatus = statusMap[input.action];

      await db
        .update(table)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(eq(table.id, input.contentId));

      await db.insert(moderationRecords).values({
        adminId: auth.sub,
        contentType: input.contentType,
        contentId: input.contentId,
        action: input.action === "hide" ? "hidden" : input.action === "restore" ? "restored" : "removed",
        reason: input.reason || null,
      });

      json(res, 200, { ok: true, status: nextStatus });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}

// keep sql referenced for typed ILIKE filters in future extensions
void sql;
