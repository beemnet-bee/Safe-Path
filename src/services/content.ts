import { api } from "./api";

export interface PostItem {
  id: string;
  orgId: string;
  slug?: string;
  title: string;
  summary: string | null;
  content: string;
  category: string | null;
  coverUrl: string | null;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  organization?: { name: string; slug: string; verified: boolean } | null;
}

export interface AnnouncementItem {
  id: string;
  orgId: string;
  title: string;
  description: string;
  imageUrl: string | null;
  priority: "normal" | "high" | "critical";
  status: string;
  publishedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  organization?: { name: string; slug: string; verified: boolean } | null;
}

export interface EventItem {
  id: string;
  orgId: string;
  slug: string;
  title: string;
  description: string;
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  region: string | null;
  city: string | null;
  mode: "online" | "physical";
  registrationUrl: string | null;
  coverUrl: string | null;
  status: string;
  createdAt: string;
  organization?: { name: string; slug: string; verified: boolean } | null;
  media?: EventMedium[];
}

export interface EventMedium {
  id: string;
  eventId: string;
  kind: string;
  url: string;
  thumbnailUrl: string | null;
  title: string | null;
  description: string | null;
}

export interface ArticleItem {
  id: string;
  orgId: string;
  slug: string;
  title: string;
  content: string;
  category: string;
  language: "en" | "am";
  coverUrl: string | null;
  relatedServices: string[];
  references: { label: string; url: string }[];
  status: string;
  publishedAt: string | null;
  createdAt: string;
  organization?: { name: string; slug: string; verified: boolean } | null;
}

export interface Paged<T> {
  page: number;
  pageSize: number;
  total: number;
}

export const contentService = {
  posts(params: { org?: string; page?: number; pageSize?: number }) {
    return api<{ posts: PostItem[]; pagination: Paged<PostItem> }>("/posts", { query: params });
  },
  myPosts(page = 1) {
    return api<{ posts: PostItem[]; pagination: { page: number; total: number } }>("/posts", {
      query: { mine: "true", page },
    });
  },
  post(id: string) {
    return api<{ post: PostItem & { organization?: { name: string; slug: string; verified: boolean } } }>(`/posts/${id}`);
  },
  createPost(body: unknown) {
    return api<{ post: PostItem }>("/posts", { method: "POST", body });
  },
  updatePost(id: string, body: unknown) {
    return api<{ post: PostItem }>(`/posts/${id}`, { method: "PATCH", body });
  },
  deletePost(id: string) {
    return api<{ ok: boolean }>(`/posts/${id}`, { method: "DELETE" });
  },

  announcements(params: { org?: string; page?: number; pageSize?: number }) {
    return api<{ announcements: AnnouncementItem[]; pagination: Paged<AnnouncementItem> }>("/announcements", {
      query: params,
    });
  },
  myAnnouncements(page = 1) {
    return api<{ announcements: AnnouncementItem[]; pagination: { page: number; total: number } }>("/announcements", {
      query: { mine: "true", page },
    });
  },
  announcement(id: string) {
    return api<{ announcement: AnnouncementItem }>(`/announcements/${id}`);
  },
  createAnnouncement(body: unknown) {
    return api<{ announcement: AnnouncementItem }>("/announcements", { method: "POST", body });
  },
  updateAnnouncement(id: string, body: unknown) {
    return api<{ announcement: AnnouncementItem }>(`/announcements/${id}`, { method: "PATCH", body });
  },
  deleteAnnouncement(id: string) {
    return api<{ ok: boolean }>(`/announcements/${id}`, { method: "DELETE" });
  },

  events(params: { scope?: string; org?: string; page?: number; pageSize?: number }) {
    return api<{ events: EventItem[]; pagination: Paged<EventItem> }>("/events", { query: params });
  },
  myEvents(page = 1) {
    return api<{ events: EventItem[]; pagination: { page: number; total: number } }>("/events", {
      query: { mine: "true", page },
    });
  },
  event(id: string) {
    return api<{ event: EventItem & { organization?: { name: string; slug: string; verified: boolean } } }>(`/events/${id}`);
  },
  createEvent(body: unknown) {
    return api<{ event: EventItem }>("/events", { method: "POST", body });
  },
  updateEvent(id: string, body: unknown) {
    return api<{ event: EventItem }>(`/events/${id}`, { method: "PATCH", body });
  },
  deleteEvent(id: string) {
    return api<{ ok: boolean }>(`/events/${id}`, { method: "DELETE" });
  },
  addEventMedia(eventId: string, body: unknown) {
    return api<{ media: EventMedium }>(`/events/${eventId}/media`, { method: "POST", body });
  },
  deleteEventMedia(eventId: string, mediaId: string) {
    return api<{ ok: boolean }>(`/events/${eventId}/media/${mediaId}`, { method: "DELETE" });
  },

  articles(params: { org?: string; category?: string; language?: string; page?: number; pageSize?: number }) {
    return api<{ articles: ArticleItem[]; pagination: Paged<ArticleItem> }>("/awareness", { query: params });
  },
  myArticles(page = 1) {
    return api<{ articles: ArticleItem[]; pagination: { page: number; total: number } }>("/awareness", {
      query: { mine: "true", page },
    });
  },
  article(slug: string) {
    return api<{ article: ArticleItem }>(`/awareness/${slug}`);
  },
  createArticle(body: unknown) {
    return api<{ article: ArticleItem }>("/awareness", { method: "POST", body });
  },
  updateArticle(slug: string, body: unknown) {
    return api<{ article: ArticleItem }>(`/awareness/${slug}`, { method: "PATCH", body });
  },
  deleteArticle(slug: string) {
    return api<{ ok: boolean }>(`/awareness/${slug}`, { method: "DELETE" });
  },
};
