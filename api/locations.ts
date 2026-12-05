import { getDb } from "@shared/db/client";
import { locations } from "@shared/db/schema";
import { asc } from "drizzle-orm";
import { json, route, type ApiRequest, type ApiResponse } from "@shared/server/http";

/** GET /api/locations — Ethiopian regions + cities used by location filters. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const db = getDb();
    const rows = await db.select().from(locations).orderBy(asc(locations.sortOrder), asc(locations.name));
    const regions = rows.filter((r) => r.type === "region");
    const cities = rows.filter((r) => r.type === "city");
    json(res, 200, {
      regions: regions.map((r) => ({ name: r.name, nameAm: r.nameAm })),
      cities: cities.map((r) => ({ name: r.name, nameAm: r.nameAm, region: null })),
    });
  })(req, res);
}
