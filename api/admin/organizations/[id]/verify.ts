import { eq } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import { organizations, organizationLicenses, verificationRecords } from "@shared/db/schema";
import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireAdmin } from "@shared/server/auth";
import { verificationDecisionSchema } from "@shared/schemas";

/**
 * POST /api/admin/organizations/[id]/verify — approve, reject, set under
 * review, or request re-verification. Only administrators can change
 * verification status; a Verified badge is never granted automatically.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const auth = await requireAdmin(req);
    const orgId = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!orgId) throw new HttpError(400, "Missing organization id");

    const input = verificationDecisionSchema.parse(await readJsonBody(req));
    const db = getDb();

    const [org] = await db.select().from(organizations).where(eq(organizations.id, orgId)).limit(1);
    if (!org) throw new HttpError(404, "Organization not found");

    const now = new Date();
    const patch: Record<string, unknown> = { updatedAt: now };

    switch (input.action) {
      case "approved":
        patch.status = "verified";
        patch.verifiedAt = now;
        patch.rejectionReason = null;
        break;
      case "rejected":
        patch.status = "rejected";
        patch.rejectionReason = input.note || "Application rejected after review.";
        patch.verifiedAt = null;
        break;
      case "under_review":
        patch.status = "under_review";
        break;
      case "reverification_requested":
        patch.status = "needs_reverification";
        patch.verifiedAt = null;
        break;
    }
    if (input.note && input.action !== "rejected") patch.internalNote = input.note;

    await db.update(organizations).set(patch).where(eq(organizations.id, orgId));

    await db.insert(verificationRecords).values({
      orgId,
      adminId: auth.sub,
      action: input.action,
      note: input.note || null,
      verificationDate: input.action === "approved" ? now : null,
    });

    if (input.action === "approved" || input.action === "rejected") {
      await db
        .update(organizationLicenses)
        .set({
          status: input.action === "approved" ? "approved" : "rejected",
          reviewedAt: now,
          reviewedBy: auth.sub,
          adminNote: input.note || null,
          isPubliclyDisplayable: input.action === "approved" && input.note?.includes("display:public")
            ? true
            : undefined,
        })
        .where(eq(organizationLicenses.orgId, orgId));
    }

    json(res, 200, {
      ok: true,
      status: input.action === "approved" ? "verified" : patch.status,
      message: `Organization ${input.action.replace(/_/g, " ")}.`,
    });
  })(req, res);
}
