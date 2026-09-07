import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { RateLimitedError } from "@/lib/errors";

/**
 * research.md #3: Upstash Redis (HTTP-based, Edge-compatible) is the only
 * store that works across stateless Vercel serverless invocations — an
 * in-memory counter would silently fail to rate-limit anything.
 */
const redis = Redis.fromEnv();

/** Per game+IP, guards against 4-digit PIN guessing (FR-007). */
export const pinAttemptLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "5 m"),
  prefix: "ratelimit:pin",
});

/** Per IP, guards against brute-forcing the single admin secret. */
export const adminLoginLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "5 m"),
  prefix: "ratelimit:admin-login",
});

/** Per visitor, protects Gemini Flash's free-tier daily quota (FR-022). */
export const searchLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "1 h"),
  prefix: "ratelimit:search",
});

/** Throws RateLimitedError when `identifier` has exceeded `limiter`'s window. */
export async function assertNotRateLimited(
  limiter: Ratelimit,
  identifier: string,
): Promise<void> {
  const { success } = await limiter.limit(identifier);
  if (!success) {
    throw new RateLimitedError();
  }
}
