import { asc, eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { emergencyContacts } from "@shared/db/schema";
import {
  json,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";

/**
 * GET /api/emergency/contacts — verified Ethiopian emergency numbers.
 * Every entry carries its verification source and last-checked date.
 * Numbers must never be invented; admins verify each one via sources.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    const db = getDb();
    const rows = await db
      .select()
      .from(emergencyContacts)
      .orderBy(asc(emergencyContacts.sortOrder));
    json(res, 200, {
      contacts: rows.map((r) => ({
        id: r.id,
        serviceName: r.serviceName,
        number: r.number,
        areaServed: r.areaServed,
        availability: r.availability,
        sourceUrl: r.sourceUrl,
        isVerified: r.isVerified,
        lastCheckedAt: r.lastCheckedAt,
      })),
    });
    void eq;
  })(req, res);
}
