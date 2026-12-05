import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizations, services, locations } from "@shared/db/schema";
import {
  json,
  getQuery,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";

/** GET /api/search/suggestions?q= — debounced type-ahead suggestions. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    const term = (getQuery(req).get("q") ?? "").trim();
    if (term.length < 2) {
      json(res, 200, { suggestions: [] });
      return;
    }
    const like = `%${term.replace(/[%_]/g, "")}%`;
    const db = getDb();

    const orgs = await db
      .select({ slug: organizations.slug, name: organizations.name, city: organizations.city })
      .from(organizations)
      .where(and(isNull(organizations.deletedAt), eq(organizations.status, "verified"), ilike(organizations.name, like)))
      .limit(4);

    const svcs = await db
      .select({ slug: services.slug, name: services.name })
      .from(services)
      .where(ilike(services.name, like))
      .limit(4);

    const cities = await db
      .select({ name: locations.name, type: locations.type })
      .from(locations)
      .where(or(ilike(locations.name, like)))
      .limit(3);

    const suggestions = [
      ...orgs.map((o) => ({ type: "organization" as const, label: o.name, value: o.slug, detail: o.city })),
      ...svcs.map((s) => ({ type: "service" as const, label: s.name, value: s.slug })),
      ...cities.map((c) => ({ type: "location" as const, label: c.name, value: c.name })),
    ];

    json(res, 200, { suggestions });
  })(req, res);
}
