import { desc, eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { userReports, organizations } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireAdmin } from "@shared/server/auth";
import { reportResolutionSchema } from "@shared/schemas";

/** GET /api/admin/reports — reported content queue. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    await requireAdmin(req);
    const db = getDb();
    const rows = await db.select().from(userReports).orderBy(desc(userReports.createdAt)).limit(100);
    json(res, 200, { reports: rows });
  })(req, res);
}

export async function resolveReport(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const auth = await requireAdmin(req);
    const id = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!id) throw new HttpError(400, "Missing report id");
    const input = reportResolutionSchema.parse(await readJsonBody(req));
    const db = getDb();
    const [updated] = await db
      .update(userReports)
      .set({
        status: input.status,
        resolutionNote: input.resolutionNote || null,
        resolvedBy: auth.sub,
        resolvedAt: new Date(),
      })
      .where(eq(userReports.id, id))
      .returning();
    if (!updated) throw new HttpError(404, "Report not found");
    void organizations;
    json(res, 200, { report: updated });
  })(req, res);
}
