import { api } from "./api";

export interface ReviewItem {
  id: string;
  displayName: string | null;
  isAnonymous: boolean;
  rating: number;
  content: string;
  status: string;
  createdAt: string;
  responses?: { id: string; responseText: string; createdAt: string }[];
}

export const reviewService = {
  byOrg(orgSlug: string, page = 1) {
    return api<{
      reviews: ReviewItem[];
      summary: { average: number | null; total: number };
      pagination: { page: number; pageSize: number; total: number };
    }>("/reviews", { query: { org: orgSlug, page } });
  },
  mine() {
    return api<{
      reviews: ReviewItem[];
      summary: { average: number | null; published: number };
    }>("/reviews", { query: { mine: "true" } });
  },
  submit(body: { orgSlug: string; rating: number; content: string; isAnonymous: boolean; displayName?: string }) {
    return api<{ review: { id: string; status: string }; message: string }>("/reviews", {
      method: "POST",
      body,
    });
  },
  respond(reviewId: string, responseText: string) {
    return api<{ response: unknown }>(`/reviews/${reviewId}/responses`, {
      method: "POST",
      body: { responseText },
    });
  },
  report(reviewId: string, reason: string, details?: string, reporterEmail?: string) {
    return api<{ report: { id: string }; message: string }>(`/reviews/${reviewId}/report`, {
      method: "POST",
      body: { reason, details, reporterEmail },
    });
  },
};
