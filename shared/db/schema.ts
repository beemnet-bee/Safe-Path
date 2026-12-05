import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  boolean,
  integer,
  smallint,
  timestamp,
  date,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import type {
  OrgStatus,
  ContentStatus,
  ReviewStatus,
  EventMode,
  EventStatus,
  AnnouncementPriority,
  ContentLanguage,
  UploadKind,
  ReportContentType,
} from "../constants";

/* ───────────────────────────── enums ───────────────────────────── */

export const orgStatusEnum = pgEnum("org_status", [
  "pending",
  "under_review",
  "verified",
  "rejected",
  "needs_reverification",
]);

export const contentStatusEnum = pgEnum("content_status", [
  "draft",
  "pending",
  "published",
  "hidden",
  "removed",
]);

export const reviewStatusEnum = pgEnum("review_status", [
  "pending",
  "published",
  "removed",
  "flagged",
]);

export const eventModeEnum = pgEnum("event_mode", ["online", "physical"]);
export const eventStatusEnum = pgEnum("event_status", [
  "upcoming",
  "ongoing",
  "completed",
  "cancelled",
]);
export const priorityEnum = pgEnum("announcement_priority", ["normal", "high", "critical"]);
export const languageEnum = pgEnum("content_language", ["en", "am"]);
export const uploadKindEnum = pgEnum("upload_kind", [
  "license",
  "logo",
  "cover",
  "image",
  "event_media",
]);
export const licenseStatusEnum = pgEnum("license_status", ["submitted", "approved", "rejected"]);
export const reportStatusEnum = pgEnum("report_status", ["open", "resolved", "dismissed"]);
export const moderationActionEnum = pgEnum("moderation_action", ["hidden", "restored", "removed"]);
export const verificationActionEnum = pgEnum("verification_action", [
  "approved",
  "rejected",
  "under_review",
  "reverification_requested",
]);
export const adminRoleEnum = pgEnum("admin_role", ["super_admin", "moderator"]);
export const orgUserRoleEnum = pgEnum("org_user_role", ["owner", "staff"]);

/* ─────────────────────────── reference data ─────────────────────────── */

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 64 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    nameAm: varchar("name_am", { length: 120 }),
    description: text("description"),
    icon: varchar("icon", { length: 64 }),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [index("categories_sort_idx").on(t.sortOrder)]
);

export const services = pgTable(
  "services",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 64 }).notNull().unique(),
    name: varchar("name", { length: 140 }).notNull(),
    nameAm: varchar("name_am", { length: 140 }),
    categorySlug: varchar("category_slug", { length: 64 }),
    icon: varchar("icon", { length: 64 }),
  },
  (t) => [index("services_category_idx").on(t.categorySlug)]
);

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /** "region" | "city" */
    type: varchar("type", { length: 16 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    nameAm: varchar("name_am", { length: 120 }),
    parentId: uuid("parent_id"),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [index("locations_type_idx").on(t.type)]
);

/* ───────────────────────────── uploads ───────────────────────────── */

export const uploads = pgTable(
  "uploads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id"),
    kind: uploadKindEnum("kind").notNull(),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    mime: varchar("mime", { length: 120 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    /** "local" | "blob" */
    storage: varchar("storage", { length: 16 }).notNull().default("local"),
    /** object storage key or URL — private documents must never be exposed directly */
    storageKey: text("storage_key").notNull(),
    visibility: varchar("visibility", { length: 16 }).notNull().default("private"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("uploads_org_idx").on(t.orgId)]
);

/* ───────────────────────── organizations ───────────────────────── */

export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 140 }).notNull().unique(),
    name: varchar("name", { length: 200 }).notNull(),
    orgType: varchar("org_type", { length: 60 }).notNull().default("ngo"),
    categorySlug: varchar("category_slug", { length: 64 }).notNull(),
    description: text("description").notNull(),
    region: varchar("region", { length: 120 }).notNull(),
    city: varchar("city", { length: 120 }).notNull(),
    address: text("address"),
    email: varchar("email", { length: 200 }).notNull().unique(),
    phone: varchar("phone", { length: 60 }),
    website: text("website"),
    logoUrl: text("logo_url"),
    coverUrl: text("cover_url"),

    // About us (public, admin approved)
    history: text("history"),
    mission: text("mission"),
    vision: text("vision"),
    objectives: text("objectives"),
    activities: text("activities"),
    targetCommunities: text("target_communities"),
    areasOfOperation: text("areas_of_operation"),
    leadership: text("leadership"),
    socialLinks: jsonb("social_links").$type<{ platform: string; url: string }[]>().default([]),

    // Verification
    status: orgStatusEnum("status").notNull().default("pending"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    internalNote: text("internal_note"),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("orgs_status_idx").on(t.status),
    index("orgs_category_idx").on(t.categorySlug),
    index("orgs_region_idx").on(t.region),
    index("orgs_city_idx").on(t.city),
  ]
);

export const organizationUsers = pgTable(
  "organization_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 200 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    position: varchar("position", { length: 120 }),
    phone: varchar("phone", { length: 60 }),
    role: orgUserRoleEnum("role").notNull().default("owner"),
    emailVerified: boolean("email_verified").notNull().default(false),
    emailToken: text("email_token"),
    emailTokenExpires: timestamp("email_token_expires", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("org_users_org_idx").on(t.orgId)]
);

export const organizationLicenses = pgTable(
  "organization_licenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    uploadId: uuid("upload_id").references(() => uploads.id, { onDelete: "set null" }),
    fileName: varchar("file_name", { length: 255 }),
    /** Public-safe reference, safe to display, e.g. LIC-2026-0042 */
    referenceCode: varchar("reference_code", { length: 40 }).notNull().unique(),
    status: licenseStatusEnum("status").notNull().default("submitted"),
    adminNote: text("admin_note"),
    isPubliclyDisplayable: boolean("is_publicly_displayable").notNull().default(false),
    redactedUploadId: uuid("redacted_upload_id").references(() => uploads.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedBy: uuid("reviewed_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("licenses_org_idx").on(t.orgId), index("licenses_status_idx").on(t.status)]
);

export const organizationServices = pgTable(
  "organization_services",
  {
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.orgId, t.serviceId] })]
);

export const operatingHours = pgTable(
  "operating_hours",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    /** 0 = Sunday … 6 = Saturday */
    dayOfWeek: smallint("day_of_week").notNull(),
    opensAt: varchar("opens_at", { length: 8 }),
    closesAt: varchar("closes_at", { length: 8 }),
    isClosed: boolean("is_closed").notNull().default(false),
  },
  (t) => [index("hours_org_idx").on(t.orgId)]
);

export const verificationRecords = pgTable(
  "verification_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    adminId: uuid("admin_id").references(() => administrators.id, { onDelete: "set null" }),
    action: verificationActionEnum("action").notNull(),
    note: text("note"),
    verificationDate: timestamp("verification_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("verif_org_idx").on(t.orgId)]
);

/* ───────────────────────────── content ───────────────────────────── */

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    title: varchar("title", { length: 220 }).notNull(),
    summary: varchar("summary", { length: 400 }),
    content: text("content").notNull(),
    category: varchar("category", { length: 80 }),
    coverUrl: text("cover_url"),
    media: jsonb("media").$type<{ url: string; caption?: string }[]>().default([]),
    status: contentStatusEnum("status").notNull().default("published"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("posts_org_idx").on(t.orgId),
    index("posts_status_idx").on(t.status),
    index("posts_published_idx").on(t.publishedAt),
  ]
);

export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 220 }).notNull(),
    description: text("description").notNull(),
    imageUrl: text("image_url"),
    priority: priorityEnum("priority").notNull().default("normal"),
    status: contentStatusEnum("status").notNull().default("published"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("ann_org_idx").on(t.orgId),
    index("ann_status_idx").on(t.status),
    index("ann_published_idx").on(t.publishedAt),
  ]
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    title: varchar("title", { length: 220 }).notNull(),
    description: text("description").notNull(),
    eventDate: date("event_date").notNull(),
    startTime: varchar("start_time", { length: 8 }),
    endTime: varchar("end_time", { length: 8 }),
    venue: varchar("venue", { length: 220 }),
    region: varchar("region", { length: 120 }),
    city: varchar("city", { length: 120 }),
    mode: eventModeEnum("mode").notNull().default("physical"),
    registrationUrl: text("registration_url"),
    coverUrl: text("cover_url"),
    status: eventStatusEnum("status").notNull().default("upcoming"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("events_org_idx").on(t.orgId),
    index("events_date_idx").on(t.eventDate),
    index("events_status_idx").on(t.status),
  ]
);

export const eventMedia = pgTable(
  "event_media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    /** "link" (external video) | "upload" */
    kind: varchar("kind", { length: 16 }).notNull().default("link"),
    url: text("url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    title: varchar("title", { length: 200 }),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("event_media_event_idx").on(t.eventId)]
);

export const awarenessArticles = pgTable(
  "awareness_articles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    title: varchar("title", { length: 220 }).notNull(),
    content: text("content").notNull(),
    category: varchar("category", { length: 80 }).notNull().default("general"),
    language: languageEnum("language").notNull().default("en"),
    coverUrl: text("cover_url"),
    relatedServices: jsonb("related_services").$type<string[]>().default([]),
    references: jsonb("references").$type<{ label: string; url: string }[]>().default([]),
    status: contentStatusEnum("status").notNull().default("published"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("articles_org_idx").on(t.orgId),
    index("articles_status_idx").on(t.status),
    index("articles_category_idx").on(t.category),
  ]
);

/* ────────────────────────── reviews & reports ────────────────────────── */

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    displayName: varchar("display_name", { length: 80 }),
    rating: smallint("rating").notNull(),
    content: text("content").notNull(),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    status: reviewStatusEnum("status").notNull().default("pending"),
    /** Salted IP hash — abuse control only, never exposed */
    ipHash: varchar("ip_hash", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("reviews_org_idx").on(t.orgId), index("reviews_status_idx").on(t.status)]
);

export const reviewResponses = pgTable(
  "review_responses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    responseText: text("response_text").notNull(),
    respondedBy: uuid("responded_by").references(() => organizationUsers.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("responses_review_idx").on(t.reviewId)]
);

export const userReports = pgTable(
  "user_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contentType: varchar("content_type", { length: 40 }).notNull(),
    contentId: uuid("content_id").notNull(),
    reason: varchar("reason", { length: 160 }).notNull(),
    details: text("details"),
    reporterEmail: varchar("reporter_email", { length: 200 }),
    status: reportStatusEnum("status").notNull().default("open"),
    resolvedBy: uuid("resolved_by").references(() => administrators.id, { onDelete: "set null" }),
    resolutionNote: text("resolution_note"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("reports_status_idx").on(t.status)]
);

export const moderationRecords = pgTable(
  "moderation_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: uuid("admin_id").references(() => administrators.id, { onDelete: "set null" }),
    contentType: varchar("content_type", { length: 40 }).notNull(),
    contentId: uuid("content_id").notNull(),
    action: moderationActionEnum("action").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("moderation_content_idx").on(t.contentType, t.contentId)]
);

/* ───────────────────────────── accounts ───────────────────────────── */

export const administrators = pgTable("administrators", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  role: adminRoleEnum("role").notNull().default("super_admin"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Reserved for future visitor accounts (e.g. named review attribution).
 * Public browsing, searching and guest reviews do NOT require an account.
 */
export const userAccounts = pgTable("user_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: varchar("display_name", { length: 80 }),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ───────────────────────── emergency data ───────────────────────── */

export const emergencyContacts = pgTable(
  "emergency_contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    serviceName: varchar("service_name", { length: 160 }).notNull(),
    number: varchar("number", { length: 40 }).notNull(),
    areaServed: varchar("area_served", { length: 160 }).notNull(),
    availability: varchar("availability", { length: 160 }),
    sourceUrl: text("source_url").notNull(),
    isVerified: boolean("is_verified").notNull().default(false),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }).defaultNow().notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("emergency_sort_idx").on(t.sortOrder)]
);

/* ───────────────────────────── relations ───────────────────────────── */

export const organizationsRelations = relations(organizations, ({ many, one }) => ({
  users: many(organizationUsers),
  licenses: many(organizationLicenses),
  posts: many(posts),
  announcements: many(announcements),
  events: many(events),
  articles: many(awarenessArticles),
  reviews: many(reviews),
  category: one(categories, {
    fields: [organizations.categorySlug],
    references: [categories.slug],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [reviews.orgId],
    references: [organizations.id],
  }),
  responses: many(reviewResponses),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [events.orgId],
    references: [organizations.id],
  }),
  media: many(eventMedia),
}));

/* ───────────────────────── inferred row types ───────────────────────── */

export type Organization = typeof organizations.$inferSelect;
export type OrganizationUser = typeof organizationUsers.$inferSelect;
export type OrganizationLicense = typeof organizationLicenses.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Service = typeof services.$inferSelect;
export type LocationRow = typeof locations.$inferSelect;
export type UploadRow = typeof uploads.$inferSelect;
export type OperatingHour = typeof operatingHours.$inferSelect;
export type VerificationRecord = typeof verificationRecords.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type EventMedium = typeof eventMedia.$inferSelect;
export type AwarenessArticle = typeof awarenessArticles.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type ReviewResponse = typeof reviewResponses.$inferSelect;
export type UserReport = typeof userReports.$inferSelect;
export type ModerationRecord = typeof moderationRecords.$inferSelect;
export type Administrator = typeof administrators.$inferSelect;
export type UserAccount = typeof userAccounts.$inferSelect;
export type EmergencyContact = typeof emergencyContacts.$inferSelect;
export type UploadKind2 = UploadKind;
export type ReportContentType2 = ReportContentType;
export type { OrgStatus, ContentStatus, ReviewStatus, EventMode, EventStatus, AnnouncementPriority, ContentLanguage };
