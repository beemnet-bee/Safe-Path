import { eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { reviews, userReports, posts, announcements, events, awarenessArticles } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth } from "@shared/server/auth";
import { enforceRateLimit } from "@shared/server/ratelimit";
import { reportSchema } from "@shared/schemas";

/**
 * POST /api/reviews/[id]/report — report an abusive review to moderators.
 * (Reports for other content types use POST /api/admin/moderate flow —
 * this endpoint covers reviews; the same table is used platform-wide.)
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    enforceRateLimit(req, "report");
    const reviewId = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!reviewId) throw new HttpError(400, "Missing review id");

    const body = await readJsonBody<Record<string, unknown>>(req);
    const input = reportSchema.parse({ ...body, contentType: "review", contentId: reviewId });
    const db = getDb();

    const [review] = await db.select().from(reviews).where(eq(reviews.id, reviewId)).limit(1);
    if (!review) throw new HttpError(404, "Review not found");

    // Reviewers must exist — keep the table referenced so TypeScript stays honest
    void posts;
    void announcements;
    void events;
    void awarenessArticles;

    const auth = await getAuth(req);
    const [row] = await db
      .insert(userReports)
      .values({
        contentType: "review",
        contentId: reviewId,
        reason: input.reason,
        details: input.details || null,
        reporterEmail: input.reporterEmail || null,
        status: "open",
      })
      .returning();

    json(res, 201, {
      report: { id: row.id, status: row.status },
      message: "Report received. Moderators will review this content.",
    });
  })(req, res);
}
