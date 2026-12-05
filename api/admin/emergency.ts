import { asc, eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { emergencyContacts } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireAdmin } from "@shared/server/auth";
import { emergencyContactSchema } from "@shared/schemas";

/**
 * GET  /api/admin/emergency — full emergency contact records.
 * POST /api/admin/emergency — add a contact (must cite a verification source).
 * PATCH /api/admin/emergency — update / re-verify / mark unverified (id in body).
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    await requireAdmin(req);
    const db = getDb();

    if (req.method === "GET") {
      const rows = await db.select().from(emergencyContacts).orderBy(asc(emergencyContacts.sortOrder));
      json(res, 200, { contacts: rows });
      return;
    }

    if (req.method === "POST") {
      const input = emergencyContactSchema.parse(await readJsonBody(req));
      const [row] = await db
        .insert(emergencyContacts)
        .values({
          serviceName: input.serviceName,
          number: input.number,
          areaServed: input.areaServed,
          availability: input.availability || null,
          sourceUrl: input.sourceUrl,
          isVerified: input.isVerified,
          lastCheckedAt: new Date(),
          sortOrder: 100,
        })
        .returning();
      json(res, 201, { contact: row });
      return;
    }

    if (req.method === "PATCH") {
      const body = await readJsonBody<{ id?: string }>(req);
      if (!body.id) throw new HttpError(400, "Missing contact id");
      const input = emergencyContactSchema.partial().parse(body);
      const patch: Record<string, unknown> = { updatedAt: new Date(), lastCheckedAt: new Date() };
      for (const key of ["serviceName", "number", "areaServed", "availability", "sourceUrl", "isVerified"] as const) {
        if (input[key] !== undefined) patch[key] = input[key] || null;
      }
      const [row] = await db
        .update(emergencyContacts)
        .set(patch)
        .where(eq(emergencyContacts.id, body.id))
        .returning();
      if (!row) throw new HttpError(404, "Contact not found");
      json(res, 200, { contact: row });
      return;
    }

    throw new HttpError(405, "Method not allowed");
  })(req, res);
}
