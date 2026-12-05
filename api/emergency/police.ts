import {
  json,
  getQuery,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { enforceRateLimit } from "@shared/server/ratelimit";
import { policeQuerySchema } from "@shared/schemas";
import { haversineKm } from "@shared/server/utils";

/**
 * GET /api/emergency/police?lat=&lon=&radius=
 * Location-based discovery of nearby police stations using OpenStreetMap's
 * Overpass API (proxied server-side to avoid CORS and to add a proper User-Agent).
 * Results are cached for 10 minutes. Data is from OSM — not an official,
 * verified listing, and the UI must say so.
 */

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface CacheEntry {
  at: number;
  data: unknown;
}

const cache = (globalThis as unknown as { __safepathPoliceCache?: Map<string, CacheEntry> }).__safepathPoliceCache ?? new Map();
(globalThis as unknown as { __safepathPoliceCache?: Map<string, CacheEntry> }).__safepathPoliceCache = cache;

const UA = "SafePathEthiopia/1.0 (BRUH-ENAT hackathon demo; contact: admin@safepath.et)";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    enforceRateLimit(req, "default");

    const parsed = policeQuerySchema.safeParse(Object.fromEntries(getQuery(req)));
    if (!parsed.success) throw new HttpError(400, "Provide lat and lon parameters");
    const { lat, lon, radius } = parsed.data;

    const key = `${lat.toFixed(3)}:${lon.toFixed(3)}:${radius}`;
    const cached = cache.get(key);
    if (cached && Date.now() - cached.at < 10 * 60_000) {
      json(res, 200, cached.data);
      return;
    }

    const query = `
      [out:json][timeout:25];
      (
        node["amenity"="police"](around:${radius},${lat},${lon});
        way["amenity"="police"](around:${radius},${lat},${lon});
        relation["amenity"="police"](around:${radius},${lat},${lon});
      );
      out center tags;
    `.trim();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);

    // Overpass mirrors — tried in order so a single outage doesn't break the feature.
    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
      "https://overpass.private.coffee/api/interpreter",
    ];

    let data: { elements?: OverpassElement[] } | null = null;
    try {
      for (const endpoint of endpoints) {
        try {
          const res2 = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA },
            body: `data=${encodeURIComponent(query)}`,
            signal: controller.signal,
          });
          if (!res2.ok) continue;
          data = (await res2.json()) as { elements?: OverpassElement[] };
          if (data) break;
        } catch {
          continue;
        }
      }
    } finally {
      clearTimeout(timeout);
    }

    if (!data) {
      // Graceful degradation: the directory service is unreachable. Never fake data.
      json(res, 200, {
        origin: { lat, lon },
        radiusKm: radius / 1000,
        source: "OpenStreetMap (Overpass API)",
        verified: false,
        available: false,
        message:
          "The police station directory is temporarily unreachable. Please use the verified emergency numbers on this page and try again shortly.",
        stations: [],
      });
      return;
    }

    const stations = (data.elements ?? [])
      .map((el) => {
        const pLat = el.lat ?? el.center?.lat;
        const pLon = el.lon ?? el.center?.lon;
        if (pLat === undefined || pLon === undefined) return null;
        const name = el.tags?.["name"] || el.tags?.["name:en"] || el.tags?.["name:am"] || "Police station";
        return {
          id: `${el.type}/${el.id}`,
          name,
          lat: pLat,
          lon: pLon,
          distanceKm: Math.round(haversineKm(lat, lon, pLat, pLon) * 10) / 10,
          address: el.tags?.["addr:street"] ?? null,
          phone: el.tags?.["phone"] ?? el.tags?.["contact:phone"] ?? null,
          openingHours: el.tags?.["opening_hours"] ?? null,
          osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 12);

    const payload = {
      origin: { lat, lon },
      radiusKm: radius / 1000,
      source: "OpenStreetMap (Overpass API)",
      verified: false,
      available: true,
      disclaimer:
        "Station locations come from OpenStreetMap community data and are not an official police listing. Distances are straight-line. In a real emergency call the verified national numbers on this page.",
      stations,
    };
    cache.set(key, { at: Date.now(), data: payload });
    json(res, 200, payload);
  })(req, res);
}
