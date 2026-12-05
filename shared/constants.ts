export const SITE_NAME = "SafePath Ethiopia";
export const SITE_TAGLINE = "Find help without knowing where to look.";

export const ORG_STATUSES = [
  "pending",
  "under_review",
  "verified",
  "rejected",
  "needs_reverification",
] as const;
export type OrgStatus = (typeof ORG_STATUSES)[number];

export const CONTENT_STATUSES = [
  "draft",
  "pending",
  "published",
  "hidden",
  "removed",
] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const REVIEW_STATUSES = ["pending", "published", "removed", "flagged"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const EVENT_MODES = ["online", "physical"] as const;
export type EventMode = (typeof EVENT_MODES)[number];

export const EVENT_STATUSES = ["upcoming", "ongoing", "completed", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const ANNOUNCEMENT_PRIORITIES = ["normal", "high", "critical"] as const;
export type AnnouncementPriority = (typeof ANNOUNCEMENT_PRIORITIES)[number];

export const LANGUAGES = ["en", "am"] as const;
export type ContentLanguage = (typeof LANGUAGES)[number];

export const UPLOAD_KINDS = [
  "license",
  "logo",
  "cover",
  "image",
  "event_media",
] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

export const REPORT_CONTENT_TYPES = [
  "review",
  "post",
  "announcement",
  "event",
  "article",
] as const;
export type ReportContentType = (typeof REPORT_CONTENT_TYPES)[number];

/** Max upload size — 3 MB (kept below the Vercel serverless 4.5 MB body limit). */
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME = ["image/png", "image/jpeg", "image/webp"];
export const ALLOWED_DOCUMENT_MIME = [...ALLOWED_IMAGE_MIME, "application/pdf"];

/** Slugs that can never be used by organizations (reserved API/UI paths). */
export const RESERVED_SLUGS = [
  "mine",
  "admin",
  "api",
  "login",
  "register",
  "dashboard",
  "search",
  "emergency",
  "organizations",
  "updates",
  "events",
  "awareness",
  "posts",
  "announcements",
  "find-help",
  "about",
  "privacy",
  "verify-email",
  "assets",
  "icons",
  "images",
];

export const PAGE_SIZE = 12;
