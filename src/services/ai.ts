import { api } from "./api";

export interface AiResult {
  configured: boolean;
  answer?: string;
  sources?: { title: string; url: string }[];
  message?: string;
}

export const aiService = {
  ask(body: { question: string; orgSlug?: string; mode?: "chat" | "summarize_org"; history?: { role: "user" | "assistant"; content: string }[] }) {
    return api<AiResult>("/ai", { method: "POST", body });
  },
};

export const searchService = {
  search(q: string, type = "all") {
    return api<{
      query: string;
      organizations?: { slug: string; name: string; description: string; city: string; region: string; categorySlug: string }[];
      posts?: { id: string; title: string; summary: string | null }[];
      events?: { id: string; title: string; eventDate: string; mode: string }[];
      articles?: { slug: string; title: string; category: string }[];
      services?: { slug: string; name: string }[];
    }>("/search", { query: { q, type } });
  },
  suggestions(q: string) {
    return api<{
      suggestions: { type: "organization" | "service" | "location"; label: string; value: string; detail?: string }[];
    }>("/search/suggestions", { query: { q } });
  },
};
