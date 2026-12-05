import { z } from "zod";
import {
  ANNOUNCEMENT_PRIORITIES,
  EVENT_MODES,
  EVENT_STATUSES,
  LANGUAGES,
  ORG_STATUSES,
  CONTENT_STATUSES,
  REPORT_CONTENT_TYPES,
  MAX_UPLOAD_BYTES,
} from "../constants";

/* ───────────────────────────── auth ───────────────────────────── */

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(100)
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10),
});

/* ─────────────────────── organization registration ─────────────────────── */

export const orgRegisterSchema = z.object({
  // Step 1 — organization information
  name: z.string().min(3, "Organization name is required").max(200),
  orgType: z.enum(["ngo", "cbo", "charity", "private_company", "government", "international_org", "other"]),
  categorySlug: z.string().min(1, "Choose a category"),
  description: z.string().min(30, "Describe the organization in at least 30 characters").max(4000),
  region: z.string().min(1, "Region is required"),
  city: z.string().min(1, "City is required"),
  address: z.string().max(300).optional().or(z.literal("")),
  phone: z.string().min(7, "Enter a valid phone number").max(30),
  website: z.string().url("Enter a valid URL").max(300).optional().or(z.literal("")),

  // Step 2 — representative information
  representativeName: z.string().min(2, "Representative name is required").max(160),
  representativePosition: z.string().min(2, "Position is required").max(120),
  email: z.string().email("Enter a valid official email"),
  representativePhone: z.string().min(7).max(30),

  // Step 3 — license submission
  license: z.object({
    fileName: z.string().min(1),
    mime: z.string(),
    dataBase64: z.string().min(50),
    sizeBytes: z.number().max(MAX_UPLOAD_BYTES, "File must be under 3 MB"),
  }),

  // Step 4 — account
  password: passwordSchema,
  agreeTerms: z.literal(true, { message: "You must accept the platform terms" }),
});

export type OrgRegisterInput = z.infer<typeof orgRegisterSchema>;

/* ─────────────────────────── profile updates ─────────────────────────── */

export const orgProfileUpdateSchema = z.object({
  description: z.string().min(30).max(4000).optional(),
  address: z.string().max(300).optional().or(z.literal("")),
  phone: z.string().max(30).optional().or(z.literal("")),
  website: z.string().url().max(300).optional().or(z.literal("")),
  region: z.string().max(120).optional(),
  city: z.string().max(120).optional(),
  history: z.string().max(6000).optional().or(z.literal("")),
  mission: z.string().max(2000).optional().or(z.literal("")),
  vision: z.string().max(2000).optional().or(z.literal("")),
  objectives: z.string().max(4000).optional().or(z.literal("")),
  activities: z.string().max(6000).optional().or(z.literal("")),
  targetCommunities: z.string().max(2000).optional().or(z.literal("")),
  areasOfOperation: z.string().max(2000).optional().or(z.literal("")),
  leadership: z.string().max(2000).optional().or(z.literal("")),
  socialLinks: z.array(z.object({ platform: z.string().max(40), url: z.string().url() })).max(8).optional(),
  serviceIds: z.array(z.string().uuid()).max(30).optional(),
  operatingHours: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        opensAt: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
        closesAt: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
        isClosed: z.boolean(),
      })
    )
    .max(7)
    .optional(),
});

export type OrgProfileUpdateInput = z.infer<typeof orgProfileUpdateSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

/* ──────────────────────────── uploads ──────────────────────────── */

export const uploadSchema = z.object({
  kind: z.enum(["license", "logo", "cover", "image", "event_media"]),
  fileName: z.string().min(1).max(255),
  mime: z.string(),
  dataBase64: z.string().min(10),
  visibility: z.enum(["public", "private"]).default("public"),
});

export type UploadInput = z.infer<typeof uploadSchema>;

/* ─────────────────────────── content: posts ─────────────────────────── */

export const postSchema = z.object({
  title: z.string().min(5, "Title is required").max(220),
  summary: z.string().max(400).optional().or(z.literal("")),
  content: z.string().min(30, "Write at least 30 characters").max(20000),
  category: z.string().max(80).optional().or(z.literal("")),
  coverUrl: z.string().max(2000).optional().or(z.literal("")),
  status: z.enum(["draft", "published"]).default("published"),
});

export type PostInput = z.infer<typeof postSchema>;

/* ─────────────────────────── announcements ─────────────────────────── */

export const announcementSchema = z.object({
  title: z.string().min(5).max(220),
  description: z.string().min(20).max(6000),
  imageUrl: z.string().max(2000).optional().or(z.literal("")),
  priority: z.enum(ANNOUNCEMENT_PRIORITIES).default("normal"),
  status: z.enum(["draft", "published"]).default("published"),
  expiresAt: z.string().datetime().optional().nullable(),
});

export type AnnouncementInput = z.infer<typeof announcementSchema>;

/* ───────────────────────────── events ───────────────────────────── */

export const eventSchema = z.object({
  title: z.string().min(5).max(220),
  description: z.string().min(20).max(8000),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  venue: z.string().max(220).optional().or(z.literal("")),
  region: z.string().max(120).optional().or(z.literal("")),
  city: z.string().max(120).optional().or(z.literal("")),
  mode: z.enum(EVENT_MODES).default("physical"),
  registrationUrl: z.string().url().max(400).optional().or(z.literal("")),
  coverUrl: z.string().max(2000).optional().or(z.literal("")),
});
export type EventInput = z.infer<typeof eventSchema>;

export const eventMediaSchema = z.object({
  kind: z.enum(["link", "upload"]).default("link"),
  url: z.string().min(5).max(2000),
  thumbnailUrl: z.string().max(2000).optional().or(z.literal("")),
  title: z.string().max(200).optional().or(z.literal("")),
  description: z.string().max(1000).optional().or(z.literal("")),
});

/* ────────────────────────── awareness articles ────────────────────────── */

export const articleSchema = z.object({
  title: z.string().min(5).max(220),
  content: z.string().min(50, "Articles must be at least 50 characters").max(30000),
  category: z.string().min(2).max(80),
  language: z.enum(LANGUAGES).default("en"),
  coverUrl: z.string().max(2000).optional().or(z.literal("")),
  relatedServices: z.array(z.string().max(80)).max(10).optional(),
  references: z.array(z.object({ label: z.string().max(160), url: z.string().url() })).max(8).optional(),
  status: z.enum(["draft", "published"]).default("published"),
});

export type ArticleInput = z.infer<typeof articleSchema>;

/* ───────────────────────────── reviews ───────────────────────────── */

export const reviewSchema = z.object({
  orgSlug: z.string().min(1),
  displayName: z.string().max(80).optional().or(z.literal("")),
  isAnonymous: z.boolean().default(false),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  content: z.string().min(15, "Tell us a bit more (15+ characters)").max(3000),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

export const reviewResponseSchema = z.object({
  responseText: z.string().min(5, "Write a response").max(2000),
});

export const reportSchema = z.object({
  contentType: z.enum(REPORT_CONTENT_TYPES),
  contentId: z.string().uuid(),
  reason: z.string().min(3).max(160),
  details: z.string().max(1000).optional().or(z.literal("")),
  reporterEmail: z.string().email().optional().or(z.literal("")),
});

/* ───────────────────────────── admin ───────────────────────────── */

export const verificationDecisionSchema = z.object({
  action: z.enum(["approved", "rejected", "under_review", "reverification_requested"]),
  note: z.string().max(2000).optional().or(z.literal("")),
});

export const moderationSchema = z.object({
  contentType: z.enum(["post", "announcement", "event", "article", "review"]),
  contentId: z.string().uuid(),
  action: z.enum(["hide", "restore", "remove"]),
  reason: z.string().max(1000).optional().or(z.literal("")),
});

export const reportResolutionSchema = z.object({
  status: z.enum(["resolved", "dismissed"]),
  resolutionNote: z.string().max(1000).optional().or(z.literal("")),
});

export const emergencyContactSchema = z.object({
  serviceName: z.string().min(2).max(160),
  number: z.string().min(3).max(40),
  areaServed: z.string().min(2).max(160),
  availability: z.string().max(160).optional().or(z.literal("")),
  sourceUrl: z.string().url("Verification source URL is required"),
  isVerified: z.boolean().default(false),
});

/* ───────────────────────── query schemas ───────────────────────── */

export const orgListQuerySchema = z.object({
  q: z.string().max(120).optional(),
  category: z.string().max(64).optional(),
  region: z.string().max(120).optional(),
  city: z.string().max(120).optional(),
  service: z.string().max(64).optional(),
  verifiedOnly: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const aiRequestSchema = z.object({
  mode: z.enum(["chat", "summarize_org"]).default("chat"),
  orgSlug: z.string().max(140).optional(),
  question: z.string().min(3).max(1000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) }))
    .max(10)
    .optional(),
});

export const policeQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().min(500).max(30000).default(8000),
});

/* Re-export shared status unions for admin filters */
export const adminOrgStatusFilter = z.enum(ORG_STATUSES).optional();
export const contentStatusFilter = z.enum(CONTENT_STATUSES).optional();
export { EVENT_STATUSES };
