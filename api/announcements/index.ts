import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { announcements, organizations } from "@shared/db/schema";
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
import { announcementSchema } from "@shared/schemas";

/**
 * GET  /api/announcements            — public announcements feed (?org=slug to filter)
 * GET  /api/announcements?mine=true  — own announcements (all statuses)
 * POST /api/announcements            — create (only organizations publish official announcements)
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const db = getDb();

    if (req.method === "GET") {
      const q = getQuery(req);
      const page = Math.max(1, Number(q.get("page") ?? 1));
      const pageSize = Math.min(48, Math.max(1, Number(q.get("pageSize") ?? 12)));

      if (q.get("mine") === "true") {
        const auth = await getAuth(req);
        if (!isOrgAuth(auth)) throw new HttpError(403, "Organization account required");
        const where = and(eq(announcements.orgId, auth.orgId), isNull(announcements.deletedAt));
        const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(announcements).where(where);
        const rows = await db
          .select()
          .from(announcements)
          .where(where)
          .orderBy(desc(announcements.createdAt))
          .limit(pageSize)
          .offset((page - 1) * pageSize);
        json(res, 200, { announcements: rows, pagination: { page, pageSize, total: Number(total) } });
        return;
      }

      const orgSlug = q.get("org");
      let orgId: string | null = null;
      if (orgSlug) {
        const [org] = await db
          .select({ id: organizations.id })
          .from(organizations)
          .where(and(eq(organizations.slug, orgSlug), isNull(organizations.deletedAt)))
          .limit(1);
        if (!org) throw new HttpError(404, "Organization not found");
        orgId = org.id;
      }
      const where = orgId
        ? and(eq(announcements.status, "published"), isNull(announcements.deletedAt), eq(announcements.orgId, orgId!))
        : and(eq(announcements.status, "published"), isNull(announcements.deletedAt));
      const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(announcements).where(where);
      const rows = await db
        .select()
        .from(announcements)
        .where(where)
        .orderBy(desc(announcements.priority), desc(announcements.publishedAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize);

      const orgIds = [...new Set(rows.map((r) => r.orgId))];
      const orgRows = orgIds.length
        ? await db
            .select({ id: organizations.id, name: organizations.name, slug: organizations.slug, status: organizations.status })
            .from(organizations)
        : [];
      const orgMap = new Map(
        orgRows.filter((o) => orgIds.includes(o.id)).map((o) => [o.id, { name: o.name, slug: o.slug, verified: o.status === "verified" }])
      );

      json(res, 200, {
        announcements: rows.map((r) => ({ ...r, organization: orgMap.get(r.orgId) ?? null })),
        pagination: { page, pageSize, total: Number(total) },
      });
      return;
    }

    if (req.method === "POST") {
      const auth = await requireOrg(req);
      const input = announcementSchema.parse(await readJsonBody(req));
      const [row] = await db
        .insert(announcements)
        .values({
          orgId: auth.orgId,
          title: input.title.trim(),
          description: input.description.trim(),
          imageUrl: input.imageUrl || null,
          priority: input.priority,
          status: input.status,
          publishedAt: input.status === "published" ? new Date() : null,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        })
        .returning();
      json(res, 201, { announcement: row });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
