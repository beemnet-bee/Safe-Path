import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import {
  organizations,
  organizationServices,
  operatingHours,
  services,
} from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireOrg } from "@shared/server/auth";
import { orgProfileUpdateSchema } from "@shared/schemas";
import { toOrgProfile } from "@shared/server/present";

/**
 * GET  /api/organizations/mine — the signed-in organization's own profile
 *      (visible regardless of verification status; includes private context).
 * PATCH /api/organizations/mine — update profile, contact info, services,
 *      about sections and operating hours. Server-side authorization enforces
 *      that an organization can only manage its own content.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    const auth = await requireOrg(req);
    const db = getDb();

    if (req.method === "GET") {
      const [org] = await db
        .select()
        .from(organizations)
        .where(and(eq(organizations.id, auth.orgId), isNull(organizations.deletedAt)))
        .limit(1);
      if (!org) throw new HttpError(404, "Organization not found");
      json(res, 200, { organization: await toOrgProfile(org) });
      return;
    }

    if (req.method !== "PATCH") throw new HttpError(405, "Method not allowed");

    const input = orgProfileUpdateSchema.parse(await readJsonBody(req));
    const [org] = await db
      .select()
      .from(organizations)
      .where(and(eq(organizations.id, auth.orgId), isNull(organizations.deletedAt)))
      .limit(1);
    if (!org) throw new HttpError(404, "Organization not found");

    const { serviceIds, operatingHours: hours, ...orgFields } = input;
    const clean = Object.fromEntries(
      Object.entries(orgFields).filter(([, v]) => v !== undefined)
    );
    if (Object.keys(clean).length) {
      await db
        .update(organizations)
        .set({ ...clean, updatedAt: new Date() })
        .where(eq(organizations.id, auth.orgId));
    }

    if (serviceIds) {
      await db.delete(organizationServices).where(eq(organizationServices.orgId, auth.orgId));
      const valid = await db.select({ id: services.id }).from(services);
      const validIds = new Set(valid.map((v) => v.id));
      for (const sid of serviceIds) {
        if (!validIds.has(sid)) continue;
        await db.insert(organizationServices).values({ orgId: auth.orgId, serviceId: sid });
      }
    }

    if (hours) {
      await db.delete(operatingHours).where(eq(operatingHours.orgId, auth.orgId));
      for (const h of hours) {
        await db.insert(operatingHours).values({
          orgId: auth.orgId,
          dayOfWeek: h.dayOfWeek,
          opensAt: h.opensAt,
          closesAt: h.closesAt,
          isClosed: h.isClosed,
        });
      }
    }

    const [updated] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, auth.orgId))
      .limit(1);
    json(res, 200, { organization: await toOrgProfile(updated) });
  })(req, res);
}
