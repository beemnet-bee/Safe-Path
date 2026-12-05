import { randomBytes, createHash } from "node:crypto";

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function randomToken(bytes = 24): string {
  return randomBytes(bytes).toString("hex");
}

export function shortCode(prefix: string): string {
  return `${prefix}-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

/** SHA-256 hex hash. Used for abuse-control fingerprints (IP etc.), never stored in clear text. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Haversine distance in kilometres. */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Generate a unique slug by checking the DB, appending -2, -3… when taken. */
export async function uniqueSlug(
  base: string,
  exists: (slug: string) => Promise<boolean>,
  reserved: string[] = []
): Promise<string> {
  const root = slugify(base) || "item";
  let candidate = root;
  let i = 1;
  while (reserved.includes(candidate) || (await exists(candidate))) {
    i += 1;
    candidate = `${root}-${i}`.slice(0, 100);
  }
  return candidate;
}
