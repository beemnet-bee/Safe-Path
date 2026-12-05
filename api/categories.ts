import { getDb } from "@shared/db/client";
import { categories, services } from "@shared/db/schema";
import { asc } from "drizzle-orm";
import { json, route, type ApiRequest, type ApiResponse } from "@shared/server/http";

/** GET /api/categories — categories + services for filters and the homepage. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const db = getDb();
    const cats = await db.select().from(categories).orderBy(asc(categories.sortOrder));
    const svcs = await db.select().from(services).orderBy(asc(services.name));
    json(res, 200, {
      categories: cats.map((c) => ({
        slug: c.slug,
        name: c.name,
        nameAm: c.nameAm,
        description: c.description,
        icon: c.icon,
      })),
      services: svcs.map((s) => ({
        id: s.id,
        slug: s.slug,
        name: s.name,
        nameAm: s.nameAm,
        categorySlug: s.categorySlug,
        icon: s.icon,
      })),
    });
  })(req, res);
}
