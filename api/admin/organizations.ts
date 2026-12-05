import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizations, organizationLicenses, uploads } from "@shared/db/schema";
import { json, getQuery, HttpError, route, type ApiRequest, type ApiResponse } from "@shared/server/http";
import { requireAdmin } from "@shared/server/auth";

/**
 * GET /api/admin/organizations?status=|q= — full registration list for the
 * verification workflow (includes license metadata, not file contents).
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    await requireAdmin(req);
    const db = getDb();
    const status = getQuery(req).get("status");
    const q = (getQuery(req).get("q") ?? "").trim();

    const conditions = [isNull(organizations.deletedAt)];
    if (status) conditions.push(eq(organizations.status, status as never));
    if (q) conditions.push(sql`(${organizations.name} ILIKE ${"%" + q + "%"} OR ${organizations.email} ILIKE ${"%" + q + "%"})`);

    const rows = await db
      .select()
      .from(organizations)
      .where(and(...conditions))
      .orderBy(desc(organizations.createdAt))
      .limit(100);

    const licenseRows = rows.length
      ? await db.select().from(organizationLicenses).orderBy(desc(organizationLicenses.createdAt)).limit(300)
      : [];

    const uploadRows = licenseRows.length
      ? await db.select({ id: uploads.id, fileName: uploads.fileName, mime: uploads.mime, sizeBytes: uploads.sizeBytes }).from(uploads).limit(400)
      : [];

    json(res, 200, {
      organizations: rows.map((o) => {
        const license = licenseRows.find((l) => l.orgId === o.id) ?? null;
        const licenseUpload = license?.uploadId ? uploadRows.find((u) => u.id === license.uploadId) ?? null : null;
        return {
          id: o.id,
          slug: o.slug,
          name: o.name,
          orgType: o.orgType,
          categorySlug: o.categorySlug,
          description: o.description,
          region: o.region,
          city: o.city,
          address: o.address,
          email: o.email,
          phone: o.phone,
          website: o.website,
          status: o.status,
          verifiedAt: o.verifiedAt,
          rejectionReason: o.rejectionReason,
          internalNote: o.internalNote,
          createdAt: o.createdAt,
          license: license
            ? {
                id: license.id,
                referenceCode: license.referenceCode,
                status: license.status,
                fileName: license.fileName,
                mime: licenseUpload?.mime ?? null,
                sizeBytes: licenseUpload?.sizeBytes ?? null,
                uploadId: license.uploadId,
                isPubliclyDisplayable: license.isPubliclyDisplayable,
                createdAt: license.createdAt,
              }
            : null,
        };
      }),
    });
  })(req, res);
}
