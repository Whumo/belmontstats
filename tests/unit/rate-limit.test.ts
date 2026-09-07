import { beforeAll, describe, expect, it, vi } from "vitest";

// assertNotRateLimited is pure w.r.t. the limiter it's given (TEST-010) —
// the module it lives in also builds real Upstash clients at import time,
// so both Upstash packages are mocked to keep this a no-network unit test.
vi.mock("@upstash/redis", () => ({
  Redis: { fromEnv: vi.fn().mockReturnValue({}) },
}));
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: Object.assign(
    vi.fn().mockImplementation(() => ({ limit: vi.fn() })),
    { slidingWindow: vi.fn() },
  ),
}));

beforeAll(() => {
  process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
});

describe("assertNotRateLimited", () => {
  it("resolves without throwing when the limiter reports success", async () => {
    const { assertNotRateLimited } = await import("@/lib/auth/rate-limit");
    const limiter = { limit: vi.fn().mockResolvedValue({ success: true }) };

    await expect(
      assertNotRateLimited(limiter as never, "1.2.3.4"),
    ).resolves.toBeUndefined();
    expect(limiter.limit).toHaveBeenCalledWith("1.2.3.4");
  });

  it("throws RateLimitedError when the limiter reports failure", async () => {
    const { assertNotRateLimited } = await import("@/lib/auth/rate-limit");
    const { RateLimitedError } = await import("@/lib/errors");
    const limiter = { limit: vi.fn().mockResolvedValue({ success: false }) };

    await expect(assertNotRateLimited(limiter as never, "1.2.3.4")).rejects.toThrow(
      RateLimitedError,
    );
  });
});
