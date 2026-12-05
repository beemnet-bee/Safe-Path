import { and, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizations, posts, events, awarenessArticles, services } from "@shared/db/schema";
import {
  json,
  getQuery,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";

/**
 * GET /api/search?q=...&type=all|organizations|posts|events|articles&page=
 * Global search across organizations, services, posts, events and articles.
 * Search history is stored client-side only (privacy by default).
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    const q = getQuery(req);
    const term = (q.get("q") ?? "").trim();
    if (term.length < 2) {
      json(res, 200, { query: term, organizations: [], posts: [], events: [], articles: [], services: [] });
      return;
    }
    const type = q.get("type") ?? "all";
    const like = `%${term.replace(/[%_]/g, "")}%`;
    const db = getDb();

    if (type === "all" || type === "organizations") {
      const orgs = await db
        .select({
          id: organizations.id,
          slug: organizations.slug,
          name: organizations.name,
          description: organizations.description,
          city: organizations.city,
          region: organizations.region,
          categorySlug: organizations.categorySlug,
          status: organizations.status,
        })
        .from(organizations)
        .where(
          and(
            isNull(organizations.deletedAt),
            eq(organizations.status, "verified"),
            or(
              ilike(organizations.name, like),
              ilike(organizations.description, like),
              ilike(organizations.city, like),
              ilike(organizations.region, like),
              ilike(organizations.categorySlug, like)
            )!
          )
        )
        .orderBy(desc(organizations.verifiedAt))
        .limit(8);
      json(res, 200, { organizations: orgs, _partial: type === "organizations" });
      if (type === "organizations") return;
    }

    const result: Record<string, unknown> = {};
    const orgVisible = sql`${posts.orgId} IN (SELECT id FROM organizations WHERE status = 'verified' AND deleted_at IS NULL)`;

    if (type === "all" || type === "posts") {
      result.posts = await db
        .select({ id: posts.id, slug: posts.slug, title: posts.title, summary: posts.summary, orgId: posts.orgId })
        .from(posts)
        .where(and(eq(posts.status, "published"), isNull(posts.deletedAt), orgVisible, or(ilike(posts.title, like), ilike(posts.content, like), ilike(posts.category, like))!))
        .orderBy(desc(posts.publishedAt))
        .limit(6);
    }
    if (type === "all" || type === "events") {
      result.events = await db
        .select({ id: events.id, slug: events.slug, title: events.title, eventDate: events.eventDate, mode: events.mode, city: events.city, orgId: events.orgId })
        .from(events)
        .where(and(isNull(events.deletedAt), sql`${events.orgId} IN (SELECT id FROM organizations WHERE status = 'verified' AND deleted_at IS NULL)`, or(ilike(events.title, like), ilike(events.description, like), ilike(events.city, like))!))
        .orderBy(desc(events.eventDate))
        .limit(6);
    }
    if (type === "all" || type === "articles") {
      result.articles = await db
        .select({ id: awarenessArticles.id, slug: awarenessArticles.slug, title: awarenessArticles.title, category: awarenessArticles.category, orgId: awarenessArticles.orgId })
        .from(awarenessArticles)
        .where(and(eq(awarenessArticles.status, "published"), isNull(awarenessArticles.deletedAt), sql`${awarenessArticles.orgId} IN (SELECT id FROM organizations WHERE status = 'verified' AND deleted_at IS NULL)`, or(ilike(awarenessArticles.title, like), ilike(awarenessArticles.content, like))!))
        .orderBy(desc(awarenessArticles.publishedAt))
        .limit(6);
    }
    if (type === "all") {
      result.services = await db
        .select({ slug: services.slug, name: services.name })
        .from(services)
        .where(or(ilike(services.name, like), ilike(services.slug, like)))
        .limit(5);
    }

    json(res, 200, { query: term, ...result });
  })(req, res);
}
