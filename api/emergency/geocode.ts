import {
  json,
  getQuery,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { enforceRateLimit } from "@shared/server/ratelimit";

/**
 * GET /api/emergency/geocode?q= — manual location search (used when the user
 * denies browser geolocation). Proxies OpenStreetMap's Nominatim service.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    enforceRateLimit(req, "default");
    const q = (getQuery(req).get("q") ?? "").trim();
    if (q.length < 3) throw new HttpError(400, "Type at least 3 characters");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("q", q);
      url.searchParams.set("format", "json");
      url.searchParams.set("limit", "5");
      url.searchParams.set("countrycodes", "et");
      const res2 = await fetch(url, {
        headers: { "User-Agent": "SafePathEthiopia/1.0 (BRUH-ENAT hackathon demo)" },
        signal: controller.signal,
      });
      if (!res2.ok) throw new Error(`Nominatim ${res2.status}`);
      const data = (await res2.json()) as { lat: string; lon: string; display_name: string; type: string }[];
      json(res, 200, {
        results: data.map((r) => ({
          lat: Number(r.lat),
          lon: Number(r.lon),
          name: r.display_name,
          type: r.type,
        })),
      });
    } catch {
      throw new HttpError(502, "Location search is temporarily unavailable. Please try again shortly.");
    } finally {
      clearTimeout(timeout);
    }
  })(req, res);
}
