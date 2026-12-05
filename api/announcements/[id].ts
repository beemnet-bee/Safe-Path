import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { announcements, organizations, moderationRecords } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth, requireOrg } from "@shared/server/auth";
import { announcementSchema } from "@shared/schemas";

/** GET / PATCH / DELETE — single announcement (own content management). */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const id = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!id) throw new HttpError(400, "Missing announcement id");
    const db = getDb();
    const auth = await getAuth(req);

    const [row] = await db
      .select()
      .from(announcements)
      .where(and(eq(announcements.id, id), isNull(announcements.deletedAt)))
      .limit(1);
    if (!row) throw new HttpError(404, "Announcement not found");

    const [org] = await db.select().from(organizations).where(eq(organizations.id, row.orgId)).limit(1);
    const isOwner = auth?.role === "org" && auth.orgId === row.orgId;
    const isAdmin = auth?.role === "admin";

    if (req.method === "GET") {
      if (row.status !== "published" && !isOwner && !isAdmin) throw new HttpError(404, "Announcement not found");
      json(res, 200, {
        announcement: {
          ...row,
          organization: org ? { name: org.name, slug: org.slug, verified: org.status === "verified" } : null,
        },
      });
      return;
    }

    if (req.method === "PATCH") {
      if (!isOwner) throw new HttpError(403, "You can only edit your own announcements");
      const input = announcementSchema.partial().parse(await readJsonBody(req));
      const patch: Record<string, unknown> = { updatedAt: new Date() };
      for (const key of ["title", "description", "priority", "status"] as const) {
        if (input[key] !== undefined) patch[key] = key === "title" || key === "description" ? String(input[key]).trim() : input[key];
      }
      if (input.imageUrl !== undefined) patch.imageUrl = input.imageUrl || null;
      if (input.expiresAt !== undefined) patch.expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
      if (input.status === "published" && !row.publishedAt) patch.publishedAt = new Date();
      const [updated] = await db.update(announcements).set(patch).where(eq(announcements.id, id)).returning();
      json(res, 200, { announcement: updated });
      return;
    }

    if (req.method === "DELETE") {
      if (!isOwner && !isAdmin) throw new HttpError(403, "Not allowed");
      await db.update(announcements).set({ deletedAt: new Date() }).where(eq(announcements.id, id));
      if (isAdmin) {
        await db.insert(moderationRecords).values({
          adminId: auth?.sub,
          contentType: "announcement",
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
