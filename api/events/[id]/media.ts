import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { eventMedia, events } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireOrg } from "@shared/server/auth";
import { eventMediaSchema } from "@shared/schemas";

/**
 * POST /api/events/[id]/media — add a recording (external video link or uploaded
 * recording reference). Large video files belong in object storage / a video
 * hosting provider, never in PostgreSQL — uploads are size-limited by the
 * upload endpoint and only their metadata is stored here.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const auth = await requireOrg(req);
    const eventId = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!eventId) throw new HttpError(400, "Missing event id");
    const db = getDb();

    const [event] = await db
      .select()
      .from(events)
      .where(and(eq(events.id, eventId), isNull(events.deletedAt)))
      .limit(1);
    if (!event) throw new HttpError(404, "Event not found");
    if (event.orgId !== auth.orgId) throw new HttpError(403, "You can only manage media for your own events");

    const input = eventMediaSchema.parse(await readJsonBody(req));
    const [row] = await db
      .insert(eventMedia)
      .values({
        eventId,
        kind: input.kind,
        url: input.url,
        thumbnailUrl: input.thumbnailUrl || null,
        title: input.title || null,
        description: input.description || null,
      })
      .returning();
    json(res, 201, { media: row });
  })(req, res);
}
