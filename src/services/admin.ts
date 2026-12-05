import { api } from "./api";

export interface AdminOrgRow {
  id: string;
  slug: string;
  name: string;
  orgType: string;
  categorySlug: string;
  description: string;
  region: string;
  city: string;
  email: string;
  phone: string | null;
  website: string | null;
  status: string;
  verifiedAt: string | null;
  rejectionReason: string | null;
  internalNote: string | null;
  createdAt: string;
  license: {
    id: string;
    referenceCode: string;
    status: string;
    fileName: string | null;
    mime: string | null;
    sizeBytes: number | null;
    uploadId: string | null;
    isPubliclyDisplayable: boolean;
    createdAt: string;
  } | null;
}

export const adminService = {
  overview() {
    return api<{
      totals: Record<string, number>;
      organizationsByStatus: { status: string; n: number }[];
    }>("/admin/overview");
  },
  organizations(status?: string, q?: string) {
    return api<{ organizations: AdminOrgRow[] }>("/admin/organizations", { query: { status, q } });
  },
  decide(orgId: string, action: "approved" | "rejected" | "under_review" | "reverification_requested", note?: string) {
    return api<{ ok: boolean; message: string }>(`/admin/organizations/${orgId}/verify`, {
      method: "POST",
      body: { action, note },
    });
  },
  moderationQueue() {
    return api<{
      posts: { id: string; title: string; status: string; createdAt: string }[];
      announcements: { id: string; title: string; status: string; createdAt: string }[];
      events: { id: string; title: string; status: string; createdAt: string }[];
      articles: { id: string; title: string; status: string; createdAt: string }[];
      reviews: { id: string; rating: number; content: string; status: string; createdAt: string; orgName: string | null }[];
      moderationLog: { id: string; contentType: string; contentId: string; action: string; reason: string | null; createdAt: string }[];
      reports: { id: string; contentType: string; contentId: string; reason: string; details: string | null; status: string; createdAt: string }[];
    }>("/admin/moderate");
  },
  moderate(body: { contentType: string; contentId: string; action: "hide" | "restore" | "remove"; reason?: string }) {
    return api<{ ok: boolean; status: string }>("/admin/moderate", { method: "POST", body });
  },
  resolveReport(id: string, status: "resolved" | "dismissed", resolutionNote?: string) {
    return api<{ report: unknown }>(`/admin/reports/${id}/resolve`, { method: "POST", body: { status, resolutionNote } });
  },
  emergencyContacts() {
    return api<{ contacts: EmergencyAdminRow[] }>("/admin/emergency");
  },
  addEmergencyContact(body: unknown) {
    return api<{ contact: EmergencyAdminRow }>("/admin/emergency", { method: "POST", body });
  },
  updateEmergencyContact(body: Record<string, unknown>) {
    return api<{ contact: EmergencyAdminRow }>("/admin/emergency", { method: "PATCH", body });
  },
};

interface EmergencyAdminRow {
  id: string;
  serviceName: string;
  number: string;
  areaServed: string;
  availability: string | null;
  sourceUrl: string;
  isVerified: boolean;
  lastCheckedAt: string;
}
