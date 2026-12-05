import { and, eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { reviews, reviewResponses } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireOrg } from "@shared/server/auth";
import { reviewResponseSchema } from "@shared/schemas";

/**
 * POST /api/reviews/[id]/responses — an organization replies to a review.
 * Organizations cannot delete legitimate reviews; they can respond or report.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const auth = await requireOrg(req);
    const reviewId = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!reviewId) throw new HttpError(400, "Missing review id");
    const db = getDb();

    const [review] = await db.select().from(reviews).where(eq(reviews.id, reviewId)).limit(1);
    if (!review) throw new HttpError(404, "Review not found");
    if (review.orgId !== auth.orgId) throw new HttpError(403, "You can only respond to reviews of your organization");

    const input = reviewResponseSchema.parse(await readJsonBody(req));
    const [row] = await db
      .insert(reviewResponses)
      .values({
        reviewId,
        orgId: auth.orgId,
        responseText: input.responseText.trim(),
        respondedBy: auth.sub,
      })
      .returning();

    json(res, 201, { response: row });
  })(req, res);
}
