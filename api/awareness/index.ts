import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { awarenessArticles, organizations } from "@shared/db/schema";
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
import { articleSchema } from "@shared/schemas";
import { uniqueSlug } from "@shared/server/utils";

/**
 * GET  /api/awareness           — public awareness articles (?org=slug, ?category=, ?language=)
 * GET  /api/awareness?mine=true — own articles (all statuses)
 * POST /api/awareness           — publish an awareness article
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
        const where = and(eq(awarenessArticles.orgId, auth.orgId), isNull(awarenessArticles.deletedAt));
        const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(awarenessArticles).where(where);
        const rows = await db
          .select()
          .from(awarenessArticles)
          .where(where)
          .orderBy(desc(awarenessArticles.createdAt))
          .limit(pageSize)
          .offset((page - 1) * pageSize);
        json(res, 200, { articles: rows, pagination: { page, pageSize, total: Number(total) } });
        return;
      }

      const conditions = [eq(awarenessArticles.status, "published"), isNull(awarenessArticles.deletedAt)];
      const orgSlug = q.get("org");
      if (orgSlug) {
        const [org] = await db
          .select({ id: organizations.id })
          .from(organizations)
          .where(and(eq(organizations.slug, orgSlug), isNull(organizations.deletedAt)))
          .limit(1);
        if (!org) throw new HttpError(404, "Organization not found");
        conditions.push(eq(awarenessArticles.orgId, org.id));
      }
      if (q.get("category")) conditions.push(eq(awarenessArticles.category, q.get("category")!));
      if (q.get("language")) conditions.push(eq(awarenessArticles.language, q.get("language") as "en" | "am"));

      const where = and(...conditions);
      const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(awarenessArticles).where(where);
      const rows = await db
        .select()
        .from(awarenessArticles)
        .where(where)
        .orderBy(desc(awarenessArticles.publishedAt))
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
        articles: rows.map((r) => ({ ...r, organization: orgMap.get(r.orgId) ?? null })),
        pagination: { page, pageSize, total: Number(total) },
      });
      return;
    }

    if (req.method === "POST") {
      const auth = await requireOrg(req);
      const input = articleSchema.parse(await readJsonBody(req));
      const slug = await uniqueSlug(input.title, async (s) => {
        const [hit] = await db.select({ id: awarenessArticles.id }).from(awarenessArticles).where(eq(awarenessArticles.slug, s)).limit(1);
        return Boolean(hit);
      });
      const [row] = await db
        .insert(awarenessArticles)
        .values({
          orgId: auth.orgId,
          slug,
          title: input.title.trim(),
          content: input.content,
          category: input.category,
          language: input.language,
          coverUrl: input.coverUrl || null,
          relatedServices: input.relatedServices ?? [],
          references: input.references ?? [],
          status: input.status,
          publishedAt: input.status === "published" ? new Date() : null,
        })
        .returning();
      json(res, 201, { article: row });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
