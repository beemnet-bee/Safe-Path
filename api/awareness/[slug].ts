import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { awarenessArticles, organizations } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth } from "@shared/server/auth";
import { articleSchema } from "@shared/schemas";

/**
 * GET    /api/awareness/[slug] — article reader (open access, no registration)
 * PATCH  /api/awareness/[slug] — update own article
 * DELETE /api/awareness/[slug] — soft-delete own article
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const slug = String((req as unknown as { __params?: Record<string, string> }).__params?.slug ?? "");
    if (!slug) throw new HttpError(400, "Missing article slug");
    const db = getDb();
    const auth = await getAuth(req);

    const [article] = await db
      .select()
      .from(awarenessArticles)
      .where(and(eq(awarenessArticles.slug, slug), isNull(awarenessArticles.deletedAt)))
      .limit(1);
    if (!article) throw new HttpError(404, "Article not found");

    const [org] = await db.select().from(organizations).where(eq(organizations.id, article.orgId)).limit(1);
    const isOwner = auth?.role === "org" && auth.orgId === article.orgId;
    const isAdmin = auth?.role === "admin";

    if (req.method === "GET") {
      if (article.status !== "published" && !isOwner && !isAdmin) throw new HttpError(404, "Article not found");
      json(res, 200, {
        article: {
          ...article,
          organization: org ? { name: org.name, slug: org.slug, verified: org.status === "verified" } : null,
        },
      });
      return;
    }

    if (req.method === "PATCH") {
      if (!isOwner) throw new HttpError(403, "You can only edit your own articles");
      const input = articleSchema.partial().parse(await readJsonBody(req));
      const patch: Record<string, unknown> = { updatedAt: new Date() };
      for (const key of ["title", "content", "category", "language", "status"] as const) {
        if (input[key] !== undefined) patch[key] = key === "title" || key === "content" ? String(input[key]).trim() : input[key];
      }
      if (input.coverUrl !== undefined) patch.coverUrl = input.coverUrl || null;
      if (input.relatedServices) patch.relatedServices = input.relatedServices;
      if (input.references) patch.references = input.references;
      if (input.status === "published" && !article.publishedAt) patch.publishedAt = new Date();
      const [updated] = await db.update(awarenessArticles).set(patch).where(eq(awarenessArticles.id, article.id)).returning();
      json(res, 200, { article: updated });
      return;
    }

    if (req.method === "DELETE") {
      if (!isOwner && !isAdmin) throw new HttpError(403, "Not allowed");
      await db.update(awarenessArticles).set({ deletedAt: new Date() }).where(eq(awarenessArticles.id, article.id));
      json(res, 200, { ok: true });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
