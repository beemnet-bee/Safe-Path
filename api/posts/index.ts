import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizations, posts } from "@shared/db/schema";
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
import { postSchema } from "@shared/schemas";
import { uniqueSlug } from "@shared/server/utils";

/**
 * GET  /api/posts            — public feed (published only), filter by ?org=slug
 * GET  /api/posts?mine=true  — the signed-in organization's own posts (all statuses)
 * POST /api/posts            — create a post (organization account required)
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const db = getDb();

    if (req.method === "GET") {
      const q = getQuery(req);
      const mine = q.get("mine") === "true";
      const page = Math.max(1, Number(q.get("page") ?? 1));
      const pageSize = Math.min(48, Math.max(1, Number(q.get("pageSize") ?? 12)));

      if (mine) {
        const auth = await getAuth(req);
        if (!isOrgAuth(auth)) throw new HttpError(403, "Organization account required");
        const where = and(eq(posts.orgId, auth.orgId), isNull(posts.deletedAt));
        const [{ n: total }] = await db
          .select({ n: sql<number>`count(*)::int` })
          .from(posts)
          .where(where);
        const rows = await db
          .select()
          .from(posts)
          .where(where)
          .orderBy(desc(posts.createdAt))
          .limit(pageSize)
          .offset((page - 1) * pageSize);
        json(res, 200, { posts: rows, pagination: { page, total: Number(total) } });
        return;
      }

      const orgSlug = q.get("org");
      const where = and(eq(posts.status, "published"), isNull(posts.deletedAt));
      let orgId: string | null = null;
      if (orgSlug) {
        const [org] = await db
          .select({ id: organizations.id, slug: organizations.slug })
          .from(organizations)
          .where(and(eq(organizations.slug, orgSlug), isNull(organizations.deletedAt)))
          .limit(1);
        if (!org) throw new HttpError(404, "Organization not found");
        orgId = org.id;
      }
      const finalWhere = orgId ? and(where, eq(posts.orgId, orgId)) : where;
      const [{ total }] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(posts)
        .where(finalWhere);
      const rows = await db
        .select({
          id: posts.id,
          orgId: posts.orgId,
          slug: posts.slug,
          title: posts.title,
          summary: posts.summary,
          content: posts.content,
          category: posts.category,
          coverUrl: posts.coverUrl,
          publishedAt: posts.publishedAt,
          createdAt: posts.createdAt,
        })
        .from(posts)
        .where(finalWhere)
        .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize);

      // Attach organization names for the feed
      const orgIds = [...new Set(rows.map((r) => r.orgId))];
      const orgRows = orgIds.length
        ? await db
            .select({ id: organizations.id, name: organizations.name, slug: organizations.slug, isVerified: organizations.status })
            .from(organizations)
            .where(isNull(organizations.deletedAt))
        : [];
      const orgMap = new Map(
        orgRows
          .filter((o) => orgIds.includes(o.id))
          .map((o) => [o.id, { name: o.name, slug: o.slug, verified: o.isVerified === "verified" }])
      );

      json(res, 200, {
        posts: rows.map((r) => ({
          ...r,
          organization: orgMap.get(r.orgId) ?? null,
        })),
        pagination: { page, pageSize, total: Number(total) },
      });
      return;
    }

    if (req.method === "POST") {
      const auth = await requireOrg(req);
      const input = postSchema.parse(await readJsonBody(req));
      const slug = await uniqueSlug(input.title, async (s) => {
        const [hit] = await db.select({ id: posts.id }).from(posts).where(eq(posts.slug, s)).limit(1);
        return Boolean(hit);
      });
      const [row] = await db
        .insert(posts)
        .values({
          orgId: auth.orgId,
          slug,
          title: input.title.trim(),
          summary: input.summary || input.content.slice(0, 200),
          content: input.content,
          category: input.category || null,
          coverUrl: input.coverUrl || null,
          status: input.status,
          publishedAt: input.status === "published" ? new Date() : null,
        })
        .returning();
      json(res, 201, { post: row });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
