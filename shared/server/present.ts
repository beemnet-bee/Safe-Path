import { getDb } from "../db/client";
import {
  organizations,
  organizationServices,
  services,
  operatingHours,
  reviews,
  posts,
  announcements,
  events,
  awarenessArticles,
  organizationLicenses,
} from "../db/schema";
import { and, avg, count, eq, isNull, ne } from "drizzle-orm";

/**
 * Shapes returned to the PUBLIC frontend. Private fields (internal notes,
 * rejection reasons, password hashes, raw license files) are never included.
 */

export interface OrgCard {
  id: string;
  slug: string;
  name: string;
  orgType: string;
  categorySlug: string;
  description: string;
  region: string;
  city: string;
  address: string | null;
  phone: string | null;
  email: string;
  website: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  isVerified: boolean;
  verifiedAt: string | null;
  status: string;
  services: { slug: string; name: string; icon: string | null }[];
  ratingAvg: number | null;
  reviewCount: number;
  createdAt: string;
}

export async function toOrgCard(row: typeof organizations.$inferSelect): Promise<OrgCard> {
  const db = getDb();
  const svc = await db
    .select({ slug: services.slug, name: services.name, icon: services.icon })
    .from(organizationServices)
    .innerJoin(services, eq(services.id, organizationServices.serviceId))
    .where(eq(organizationServices.orgId, row.id))
    .limit(6);

  const [rating] = await db
    .select({ avg: avg(reviews.rating), n: count() })
    .from(reviews)
    .where(and(eq(reviews.orgId, row.id), eq(reviews.status, "published")));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    orgType: row.orgType,
    categorySlug: row.categorySlug,
    description: row.description,
    region: row.region,
    city: row.city,
    address: row.address,
    phone: row.phone,
    email: row.email,
    website: row.website,
    logoUrl: row.logoUrl,
    coverUrl: row.coverUrl,
    isVerified: row.status === "verified",
    verifiedAt: row.verifiedAt?.toISOString() ?? null,
    status: row.status,
    services: svc,
    ratingAvg: rating?.avg ? Math.round(Number(rating.avg) * 10) / 10 : null,
    reviewCount: Number(rating?.n ?? 0),
    createdAt: row.createdAt.toISOString(),
  };
}

export interface OrgProfile extends OrgCard {
  history: string | null;
  mission: string | null;
  vision: string | null;
  objectives: string | null;
  activities: string | null;
  targetCommunities: string | null;
  areasOfOperation: string | null;
  leadership: string | null;
  socialLinks: { platform: string; url: string }[];
  operatingHours: { dayOfWeek: number; opensAt: string | null; closesAt: string | null; isClosed: boolean }[];
  stats: {
    publishedPosts: number;
    upcomingEvents: number;
    completedEvents: number;
    announcements: number;
    articles: number;
    reviewResponses: number;
  };
  license: {
    referenceCode: string;
    verifiedAt: string | null;
    publiclyDisplayable: boolean;
    documentUrl: string | null;
  } | null;
}

export async function toOrgProfile(row: typeof organizations.$inferSelect): Promise<OrgProfile> {
  const base = await toOrgCard(row);
  const db = getDb();

  const hours = await db
    .select({
      dayOfWeek: operatingHours.dayOfWeek,
      opensAt: operatingHours.opensAt,
      closesAt: operatingHours.closesAt,
      isClosed: operatingHours.isClosed,
    })
    .from(operatingHours)
    .where(eq(operatingHours.orgId, row.id))
    .orderBy(operatingHours.dayOfWeek);

  const [postCount] = await db
    .select({ n: count() })
    .from(posts)
    .where(and(eq(posts.orgId, row.id), eq(posts.status, "published"), isNull(posts.deletedAt)));
  const [annCount] = await db
    .select({ n: count() })
    .from(announcements)
    .where(and(eq(announcements.orgId, row.id), eq(announcements.status, "published"), isNull(announcements.deletedAt)));
  const [upcoming] = await db
    .select({ n: count() })
    .from(events)
    .where(and(eq(events.orgId, row.id), eq(events.status, "upcoming"), isNull(events.deletedAt)));
  const [completed] = await db
    .select({ n: count() })
    .from(events)
    .where(and(eq(events.orgId, row.id), eq(events.status, "completed"), isNull(events.deletedAt)));
  const [articleCount] = await db
    .select({ n: count() })
    .from(awarenessArticles)
    .where(and(eq(awarenessArticles.orgId, row.id), eq(awarenessArticles.status, "published"), isNull(awarenessArticles.deletedAt)));
  const [responded] = await db
    .select({ n: count() })
    .from(reviews)
    .where(and(eq(reviews.orgId, row.id), ne(reviews.status, "pending")));

  const [license] = await db
    .select()
    .from(organizationLicenses)
    .where(and(eq(organizationLicenses.orgId, row.id), eq(organizationLicenses.status, "approved")))
    .limit(1);

  return {
    ...base,
    history: row.history,
    mission: row.mission,
    vision: row.vision,
    objectives: row.objectives,
    activities: row.activities,
    targetCommunities: row.targetCommunities,
    areasOfOperation: row.areasOfOperation,
    leadership: row.leadership,
    socialLinks: row.socialLinks ?? [],
    operatingHours: hours,
    stats: {
      publishedPosts: Number(postCount?.n ?? 0),
      upcomingEvents: Number(upcoming?.n ?? 0),
      completedEvents: Number(completed?.n ?? 0),
      announcements: Number(annCount?.n ?? 0),
      articles: Number(articleCount?.n ?? 0),
      reviewResponses: Number(responded?.n ?? 0),
    },
    license: license
      ? {
          referenceCode: license.referenceCode,
          verifiedAt: row.verifiedAt?.toISOString() ?? license.reviewedAt?.toISOString() ?? null,
          publiclyDisplayable: license.isPubliclyDisplayable,
          documentUrl: license.isPubliclyDisplayable
            ? license.redactedUploadId
              ? `/api/uploads/${license.redactedUploadId}`
              : null
            : null,
        }
      : null,
  };
}

/** Only public content ever leaves the API through these filters. */
export const publicPostWhere = (orgId: string) =>
  and(eq(posts.orgId, orgId), eq(posts.status, "published"), isNull(posts.deletedAt));
export const publicAnnouncementWhere = (orgId: string) =>
  and(eq(announcements.orgId, orgId), eq(announcements.status, "published"), isNull(announcements.deletedAt));
export const publicEventWhere = (orgId: string) =>
  and(eq(events.orgId, orgId), isNull(events.deletedAt));
export const publicArticleWhere = (orgId: string) =>
  and(eq(awarenessArticles.orgId, orgId), eq(awarenessArticles.status, "published"), isNull(awarenessArticles.deletedAt));
