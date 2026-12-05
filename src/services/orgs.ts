import { api } from "./api";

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

export interface CategoryInfo {
  slug: string;
  name: string;
  nameAm: string | null;
  description: string | null;
  icon: string | null;
}

export interface ServiceInfo {
  id: string;
  slug: string;
  name: string;
  nameAm: string | null;
  categorySlug: string | null;
  icon: string | null;
}

export const orgService = {
  async list(params: {
    q?: string;
    category?: string;
    region?: string;
    city?: string;
    service?: string;
    verifiedOnly?: boolean;
    page?: number;
    pageSize?: number;
  }) {
    return api<{
      organizations: OrgCard[];
      pagination: { page: number; pageSize: number; total: number; totalPages: number };
    }>("/organizations", { query: { ...params, verifiedOnly: params.verifiedOnly ? "true" : undefined } });
  },
  async bySlug(slug: string) {
    return api<{ organization: OrgProfile }>(`/organizations/${encodeURIComponent(slug)}`);
  },
  async mine() {
    return api<{ organization: OrgProfile }>("/organizations/mine");
  },
  async updateMine(payload: unknown) {
    return api<{ organization: OrgProfile }>("/organizations/mine", { method: "PATCH", body: payload });
  },
  async categories() {
    return api<{ categories: CategoryInfo[]; services: ServiceInfo[] }>("/categories");
  },
  async locations() {
    return api<{ regions: { name: string; nameAm: string | null }[]; cities: { name: string; nameAm: string | null }[] }>(
      "/locations"
    );
  },
};
