import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { events, organizations } from "@shared/db/schema";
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
import { eventSchema } from "@shared/schemas";
import { uniqueSlug } from "@shared/server/utils";

/**
 * GET  /api/events           — public events (?scope=upcoming|past|online|physical, ?org=slug)
 * GET  /api/events?mine=true — own events (all statuses)
 * POST /api/events           — create event
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const db = getDb();

    if (req.method === "GET") {
      const q = getQuery(req);
      const page = Math.max(1, Number(q.get("page") ?? 1));
      const pageSize = Math.min(48, Math.max(1, Number(q.get("pageSize") ?? 12)));
      const scope = q.get("scope");
      const orgSlug = q.get("org");

      if (q.get("mine") === "true") {
        const auth = await getAuth(req);
        if (!isOrgAuth(auth)) throw new HttpError(403, "Organization account required");
        const where = and(eq(events.orgId, auth.orgId), isNull(events.deletedAt));
        const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(events).where(where);
        const rows = await db
          .select()
          .from(events)
          .where(where)
          .orderBy(desc(events.eventDate))
          .limit(pageSize)
          .offset((page - 1) * pageSize);
        json(res, 200, { events: rows, pagination: { page, pageSize, total: Number(total) } });
        return;
      }

      const conditions = [isNull(events.deletedAt)];
      if (scope === "upcoming") conditions.push(sql`${events.eventDate} >= CURRENT_DATE`);
      if (scope === "past") conditions.push(sql`${events.eventDate} < CURRENT_DATE`);
      if (scope === "online") conditions.push(eq(events.mode, "online"));
      if (scope === "physical") conditions.push(eq(events.mode, "physical"));
      if (orgSlug) {
        const [org] = await db
          .select({ id: organizations.id })
          .from(organizations)
          .where(and(eq(organizations.slug, orgSlug), isNull(organizations.deletedAt)))
          .limit(1);
        if (!org) throw new HttpError(404, "Organization not found");
        conditions.push(eq(events.orgId, org.id));
      } else {
        // Public listing only shows published events of organizations that are visible
        conditions.push(
          sql`${events.orgId} IN (SELECT id FROM organizations WHERE status IN ('verified','under_review') AND deleted_at IS NULL)`
        );
      }

      const where = and(...conditions);
      const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(events).where(where);
      const rows = await db
        .select()
        .from(events)
        .where(where)
        .orderBy(scope === "past" ? desc(events.eventDate) : asc(events.eventDate))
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
        events: rows.map((r) => ({ ...r, organization: orgMap.get(r.orgId) ?? null })),
        pagination: { page, pageSize, total: Number(total) },
      });
      return;
    }

    if (req.method === "POST") {
      const auth = await requireOrg(req);
      const input = eventSchema.parse(await readJsonBody(req));
      const slug = await uniqueSlug(input.title, async (s) => {
        const [hit] = await db.select({ id: events.id }).from(events).where(eq(events.slug, s)).limit(1);
        return Boolean(hit);
      });
      const [row] = await db
        .insert(events)
        .values({
          orgId: auth.orgId,
          slug,
          title: input.title.trim(),
          description: input.description.trim(),
          eventDate: input.eventDate,
          startTime: input.startTime || null,
          endTime: input.endTime || null,
          venue: input.venue || null,
          region: input.region || null,
          city: input.city || null,
          mode: input.mode,
          registrationUrl: input.registrationUrl || null,
          coverUrl: input.coverUrl || null,
          status: new Date(`${input.eventDate}T23:59:59`) >= new Date() ? "upcoming" : "completed",
        })
        .returning();
      json(res, 201, { event: row });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
