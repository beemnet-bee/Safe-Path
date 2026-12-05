import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { posts, organizations, moderationRecords } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth, requireOrg } from "@shared/server/auth";
import { postSchema } from "@shared/schemas";

/**
 * GET    /api/posts/[id] — single post (published for public; drafts for owner/admin)
 * PATCH  /api/posts/[id] — update own post
 * DELETE /api/posts/[id] — soft-delete own post
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const id = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!id) throw new HttpError(400, "Missing post id");
    const db = getDb();
    const auth = await getAuth(req);

    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, id), isNull(posts.deletedAt)))
      .limit(1);
    if (!post) throw new HttpError(404, "Post not found");

    const [org] = await db.select().from(organizations).where(eq(organizations.id, post.orgId)).limit(1);
    const isOwner = auth?.role === "org" && auth.orgId === post.orgId;
    const isAdmin = auth?.role === "admin";

    if (req.method === "GET") {
      if (post.status !== "published" && !isOwner && !isAdmin) throw new HttpError(404, "Post not found");
      json(res, 200, {
        post: { ...post, organization: org ? { name: org.name, slug: org.slug, verified: org.status === "verified" } : null },
      });
      return;
    }

    if (req.method === "PATCH") {
      if (!isOwner) throw new HttpError(403, "You can only edit your own posts");
      const input = postSchema.partial().parse(await readJsonBody(req));
      const patch: Record<string, unknown> = { updatedAt: new Date() };
      if (input.title !== undefined) patch.title = input.title.trim();
      if (input.summary !== undefined) patch.summary = input.summary || null;
      if (input.content !== undefined) patch.content = input.content;
      if (input.category !== undefined) patch.category = input.category || null;
      if (input.coverUrl !== undefined) patch.coverUrl = input.coverUrl || null;
      if (input.status !== undefined) {
        patch.status = input.status;
        if (input.status === "published" && !post.publishedAt) patch.publishedAt = new Date();
      }
      const [updated] = await db.update(posts).set(patch).where(eq(posts.id, id)).returning();
      json(res, 200, { post: updated });
      return;
    }

    if (req.method === "DELETE") {
      if (!isOwner && !isAdmin) throw new HttpError(403, "Not allowed");
      await db.update(posts).set({ deletedAt: new Date() }).where(eq(posts.id, id));
      if (isAdmin) {
        await db.insert(moderationRecords).values({
          adminId: auth?.sub,
          contentType: "post",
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
