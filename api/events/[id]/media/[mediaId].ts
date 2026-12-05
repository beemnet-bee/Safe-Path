import { and, eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { eventMedia, events } from "@shared/db/schema";
import {
  json,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth } from "@shared/server/auth";

/** DELETE /api/events/[id]/media/[mediaId] — remove an event recording (owner or admin). */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "DELETE") throw new HttpError(405, "Method not allowed");
    const params = (req as unknown as { __params?: Record<string, string> }).__params ?? {};
    const auth = await getAuth(req);
    if (!auth) throw new HttpError(401, "Authentication required");
    const db = getDb();

    const [media] = await db.select().from(eventMedia).where(eq(eventMedia.id, params.mediaId ?? "")).limit(1);
    if (!media) throw new HttpError(404, "Media not found");
    const [event] = await db.select().from(events).where(eq(events.id, media.eventId)).limit(1);
    if (!event) throw new HttpError(404, "Event not found");

    const isOwner = auth.role === "org" && auth.orgId === event.orgId;
    if (!isOwner && auth.role !== "admin") throw new HttpError(403, "Not allowed");

    await db.delete(eventMedia).where(and(eq(eventMedia.id, media.id)));
    json(res, 200, { ok: true });
  })(req, res);
}
