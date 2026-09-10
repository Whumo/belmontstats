import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { syncStatus } from "@/schema";
import {
  acquireLock,
  getSyncHealth,
  recordSuccess,
  releaseLock,
} from "@/lib/scraper/sync-lock";
import { SyncInProgressError } from "@/lib/errors";

/** T045 (US8, FR-046, research.md #1): the atomic lock correctly serializes two concurrent callers. */
describe("sync-lock", () => {
  beforeEach(async () => {
    await db.delete(syncStatus);
    await db
      .insert(syncStatus)
      .values([{ source: "swimcloud" }, { source: "milesplit" }]);
  });

  it("one of two concurrent acquireLock calls succeeds, the other is rejected", async () => {
    const results = await Promise.allSettled([
      acquireLock("swimcloud"),
      acquireLock("swimcloud"),
    ]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      SyncInProgressError,
    );
  });

  it("releaseLock allows a subsequent acquireLock to succeed", async () => {
    await acquireLock("milesplit");
    await expect(acquireLock("milesplit")).rejects.toThrow(SyncInProgressError);

    await releaseLock("milesplit");
    await expect(acquireLock("milesplit")).resolves.toBeUndefined();
  });

  it("locking one source doesn't block the other", async () => {
    await acquireLock("swimcloud");
    await expect(acquireLock("milesplit")).resolves.toBeUndefined();
  });

  it("getSyncHealth reports stale when never synced, not stale after recordSuccess", async () => {
    const before = await getSyncHealth("swimcloud");
    expect(before.stale).toBe(true);
    expect(before.lastSuccessAt).toBeNull();

    await recordSuccess("swimcloud");

    const after = await getSyncHealth("swimcloud");
    expect(after.stale).toBe(false);
    expect(after.lastSuccessAt).not.toBeNull();
  });
});
