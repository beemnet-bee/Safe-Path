import { and, asc, desc, eq, ilike, isNull, or, sql, inArray } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizations, organizationServices, services } from "@shared/db/schema";
import {
  json,
  getQuery,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { orgListQuerySchema } from "@shared/schemas";
import { toOrgCard } from "@shared/server/present";
import { PAGE_SIZE } from "@shared/constants";

/**
 * GET /api/organizations — public directory with search, filters and pagination.
 * Query: q, category, region, city, service, verifiedOnly, page, pageSize
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    const q = orgListQuerySchema.parse(Object.fromEntries(getQuery(req)));
    const db = getDb();

    const conditions = [isNull(organizations.deletedAt), or(eq(organizations.status, "verified"), eq(organizations.status, "under_review"))];
    if (q.verifiedOnly === "true") {
      conditions.length = 0;
      conditions.push(isNull(organizations.deletedAt), eq(organizations.status, "verified"));
    }
    if (q.q) {
      const term = `%${q.q.trim()}%`;
      conditions.push(
        or(
          ilike(organizations.name, term),
          ilike(organizations.description, term),
          ilike(organizations.city, term),
          ilike(organizations.region, term)
        )!
      );
    }
    if (q.category) conditions.push(eq(organizations.categorySlug, q.category));
    if (q.region) conditions.push(eq(organizations.region, q.region));
    if (q.city) conditions.push(eq(organizations.city, q.city));

    if (q.service) {
      const [svc] = await db.select().from(services).where(eq(services.slug, q.service)).limit(1);
      if (svc) {
        const links = await db
          .select({ orgId: organizationServices.orgId })
          .from(organizationServices)
          .where(eq(organizationServices.serviceId, svc.id));
        const ids = links.map((l) => l.orgId);
        conditions.push(ids.length ? inArray(organizations.id, ids) : sql`false`);
      } else {
        conditions.push(sql`false`);
      }
    }

    const where = and(...conditions);
    const [{ n: total }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(organizations)
      .where(where);

    const rows = await db
      .select()
      .from(organizations)
      .where(where)
      .orderBy(desc(organizations.createdAt))
      .limit(q.pageSize)
      .offset((q.page - 1) * q.pageSize);

    const cards = await Promise.all(rows.map(toOrgCard));
    // verified first, then by creation
    cards.sort((a, b) => Number(b.isVerified) - Number(a.isVerified));

    json(res, 200, {
      organizations: cards,
      pagination: {
        page: q.page,
        pageSize: q.pageSize,
        total: Number(total),
        totalPages: Math.max(1, Math.ceil(Number(total) / q.pageSize)),
      },
    });
  })(req, res);
}
