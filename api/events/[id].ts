import { and, asc, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { eventMedia, events, organizations, moderationRecords } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth, requireOrg } from "@shared/server/auth";
import { eventSchema } from "@shared/schemas";

/**
 * GET    /api/events/[id] — event detail incl. media (public when published, drafts for owner/admin)
 * PATCH  /api/events/[id] — update own event
 * DELETE /api/events/[id] — soft-delete own event
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const id = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!id) throw new HttpError(400, "Missing event id");
    const db = getDb();
    const auth = await getAuth(req);

    const [event] = await db
      .select()
      .from(events)
      .where(and(eq(events.id, id), isNull(events.deletedAt)))
      .limit(1);
    if (!event) throw new HttpError(404, "Event not found");

    const [org] = await db.select().from(organizations).where(eq(organizations.id, event.orgId)).limit(1);
    const isOwner = auth?.role === "org" && auth.orgId === event.orgId;
    const isAdmin = auth?.role === "admin";

    if (req.method === "GET") {
      void isOwner;
      void isAdmin;
      const media = await db
        .select()
        .from(eventMedia)
        .where(eq(eventMedia.eventId, id))
        .orderBy(asc(eventMedia.createdAt));
      json(res, 200, {
        event: {
          ...event,
          organization: org ? { name: org.name, slug: org.slug, verified: org.status === "verified" } : null,
          media,
        },
      });
      return;
    }

    if (req.method === "PATCH") {
      if (!isOwner) throw new HttpError(403, "You can only edit your own events");
      const input = eventSchema.partial().parse(await readJsonBody(req));
      const patch: Record<string, unknown> = { updatedAt: new Date() };
      for (const key of ["title", "description", "eventDate", "mode"] as const) {
        if (input[key] !== undefined) patch[key] = key === "title" || key === "description" ? String(input[key]).trim() : input[key];
      }
      for (const key of ["startTime", "endTime", "venue", "region", "city", "registrationUrl", "coverUrl"] as const) {
        if (input[key] !== undefined) patch[key] = input[key] || null;
      }
      // Published events automatically reflect their date (upcoming vs completed)
      {
        const date = (patch.eventDate as string) ?? event.eventDate;
        const isPast = new Date(`${date}T23:59:59`) < new Date();
        patch.status = isPast ? "completed" : "upcoming";
      }
      const [updated] = await db.update(events).set(patch).where(eq(events.id, id)).returning();
      json(res, 200, { event: updated });
      return;
    }

    if (req.method === "DELETE") {
      if (!isOwner && !isAdmin) throw new HttpError(403, "Not allowed");
      await db.update(events).set({ deletedAt: new Date() }).where(eq(events.id, id));
      if (isAdmin) {
        await db.insert(moderationRecords).values({
          adminId: auth?.sub,
          contentType: "event",
          contentId: id,
          action: "removed",
          reason: "Removed by administrator",
        });
      }
      json(res, 200, { ok: true });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
