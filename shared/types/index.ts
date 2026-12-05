/**
 * Shared type surface — frontend and backend agree on these shapes.
 * Row types are inferred from the Drizzle schema (single source of truth);
 * this module re-exports the public API contracts used by both sides.
 */
export type {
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

export type {
  Organization,
  OrganizationUser,
  OrganizationLicense,
  Category,
  Service,
  LocationRow,
  UploadRow,
  OperatingHour,
  VerificationRecord,
  Post,
  Announcement,
  EventRow,
  EventMedium,
  AwarenessArticle,
  Review,
  ReviewResponse,
  UserReport,
  ModerationRecord,
  Administrator,
  EmergencyContact,
} from "../db/schema";

export type { OrgCard, OrgProfile } from "../server/present";
export type { AuthPayload } from "../server/auth";
export type { AiResult, AiSource } from "../server/ai";
