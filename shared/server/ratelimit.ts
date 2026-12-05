import { HttpError, getClientIp, type ApiRequest } from "./http";
import { sha256 } from "./utils";

/**
 * Simple in-memory sliding-window rate limiter.
 *
 * Note: on Vercel each function instance has its own memory, so this is a
 * per-instance guard that blunts obvious abuse (credential stuffing, review
 * spam, upload flooding). For strict global limits, plug in a shared store
 * (e.g. Upstash Redis) — the call sites do not change.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const globalBuckets = globalThis as unknown as { __safepathRateBuckets?: Map<string, Bucket> };
const buckets: Map<string, Bucket> = globalBuckets.__safepathRateBuckets ?? new Map();
globalBuckets.__safepathRateBuckets = buckets;

export const RATE_LIMITS = {
  auth: { limit: 10, windowMs: 15 * 60_000 },
  review: { limit: 5, windowMs: 60 * 60_000 },
  upload: { limit: 20, windowMs: 60 * 60_000 },
  ai: { limit: 20, windowMs: 10 * 60_000 },
  report: { limit: 10, windowMs: 60 * 60_000 },
  default: { limit: 300, windowMs: 60_000 },
} as const;

export type RateLimitScope = keyof typeof RATE_LIMITS;

export function enforceRateLimit(req: ApiRequest, scope: RateLimitScope): void {
  const { limit, windowMs } = RATE_LIMITS[scope];
  const key = `${scope}:${sha256(getClientIp(req))}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const retryIn = Math.ceil((bucket.resetAt - now) / 1000);
    throw new HttpError(429, `Too many requests. Try again in ${retryIn} seconds.`);
  }
  // opportunistic cleanup
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k);
  }
}
