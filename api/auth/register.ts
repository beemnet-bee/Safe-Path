import bcrypt from "bcryptjs";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@shared/db/client";
import {
  organizations,
  organizationUsers,
  organizationLicenses,
  operatingHours,
} from "@shared/db/schema";
import { json, readJsonBody, HttpError, route, type ApiRequest, type ApiResponse } from "@shared/server/http";
import { enforceRateLimit } from "@shared/server/ratelimit";
import { orgRegisterSchema } from "@shared/schemas";
import { RESERVED_SLUGS } from "@shared/constants";
import { putFile } from "@shared/server/storage";
import { slugify, randomToken, shortCode } from "@shared/server/utils";

/**
 * POST /api/auth/register — organization registration (spec steps 1-5 in one
 * validated transaction-ish sequence): organization info, representative,
 * license upload, account creation, submission for verification.
 *
 * Email verification: no mail provider is configured in the demo, so the
 * verification token is returned to the UI (clearly marked demo mode).
 * For production, wire an email service (Resend/SES/SMTP) to emailToken below.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    enforceRateLimit(req, "auth");

    const body = await readJsonBody(req);
    const input = orgRegisterSchema.parse(body);
    const db = getDb();

    const email = input.email.toLowerCase().trim();

    // Duplicate registration detection (email + similar org name)
    const [existingUser] = await db
      .select({ id: organizationUsers.id })
      .from(organizationUsers)
      .where(eq(organizationUsers.email, email))
      .limit(1);
    if (existingUser) throw new HttpError(409, "An account with this email already exists");

    const [existingOrg] = await db
      .select({ id: organizations.id, slug: organizations.slug })
      .from(organizations)
      .where(and(isNull(organizations.deletedAt), eq(organizations.name, input.name.trim())))
      .limit(1);
    if (existingOrg) {
      throw new HttpError(409, "An organization with this exact name is already registered");
    }

    // Slug generation with collision handling
    let slug = slugify(input.name) || "organization";
    if (RESERVED_SLUGS.includes(slug)) slug = `${slug}-org`;
    let attempt = slug;
    let i = 1;
    while (true) {
      const [taken] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.slug, attempt))
        .limit(1);
      if (!taken) break;
      i += 1;
      attempt = `${slug}-${i}`.slice(0, 130);
    }
    slug = attempt;

    // License upload (stored privately — never publicly accessible)
    const upload = await putFile({
      kind: "license",
      fileName: input.license.fileName,
      mime: input.license.mime,
      dataBase64: input.license.dataBase64,
      visibility: "private",
    });

    const passwordHash = await bcrypt.hash(input.password, 10);
    const emailToken = randomToken(20);

    const [org] = await db
      .insert(organizations)
      .values({
        slug,
        name: input.name.trim(),
        orgType: input.orgType,
        categorySlug: input.categorySlug,
        description: input.description.trim(),
        region: input.region,
        city: input.city,
        address: input.address || null,
        email,
        phone: input.phone,
        website: input.website || null,
        status: "pending",
      })
      .returning();

    await db.insert(organizationUsers).values({
      orgId: org.id,
      email,
      passwordHash,
      fullName: input.representativeName.trim(),
      position: input.representativePosition.trim(),
      phone: input.representativePhone,
      role: "owner",
      emailVerified: false,
      emailToken,
      emailTokenExpires: new Date(Date.now() + 48 * 3600 * 1000),
    });

    await db.insert(organizationLicenses).values({
      orgId: org.id,
      uploadId: upload.id,
      fileName: input.license.fileName,
      referenceCode: shortCode("LIC"),
      status: "submitted",
    });

    // Default operating hours (Mon–Fri 08:30–17:30, Sat until 12:30, Sun closed)
    const defaults = [
      { day: 0, closed: true },
      { day: 1, closed: false },
      { day: 2, closed: false },
      { day: 3, closed: false },
      { day: 4, closed: false },
      { day: 5, closed: false },
      { day: 6, closed: true },
    ];
    for (const d of defaults) {
      await db.insert(operatingHours).values({
        orgId: org.id,
        dayOfWeek: d.day,
        opensAt: d.closed ? null : "08:30",
        closesAt: d.closed ? null : d.day === 6 ? "12:30" : "17:30",
        isClosed: d.closed,
      });
    }

    json(res, 201, {
      organization: { id: org.id, slug: org.slug, name: org.name, status: org.status },
      message:
        "Registration submitted. Your organization is now pending verification by a SafePath administrator.",
      // DEMO MODE ONLY — with a mail provider configured this token is emailed instead.
      emailVerification: {
        demoVerificationUrl: `/verify-email?token=${emailToken}`,
        note: "Demo mode: no email provider is configured, so the verification link is returned here. In production this link is emailed.",
      },
    });
  })(req, res);
}
