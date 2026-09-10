import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { syncStatus } from "@/schema";
import { SyncInProgressError } from "@/lib/errors";
import type { SyncSource } from "./types";

/**
 * Atomic sync-lock (research.md #1, FR-046): a single conditional
 * `UPDATE ... WHERE locked_at IS NULL` — the same atomicity property
 * `lib/auth/rate-limit.ts`'s `INSERT ... ON CONFLICT` already relies on
 * for Vercel's stateless concurrent serverless invocations. Zero rows
 * returned means another sync is already in progress.
 */
export async function acquireLock(source: SyncSource): Promise<void> {
  const rows = await db
    .update(syncStatus)
    .set({ lockedAt: new Date(), lastAttemptAt: new Date() })
    .where(and(eq(syncStatus.source, source), isNull(syncStatus.lockedAt)))
    .returning({ source: syncStatus.source });
  if (rows.length === 0) {
    throw new SyncInProgressError();
  }
}

/** Unconditional release — called on both success and failure (contracts/sync-status.md). */
export async function releaseLock(source: SyncSource): Promise<void> {
  await db
    .update(syncStatus)
    .set({ lockedAt: null })
    .where(eq(syncStatus.source, source));
}

/** Only called on a successful run — this is what FR-038's staleness banner reads. */
export async function recordSuccess(source: SyncSource): Promise<void> {
  await db
    .update(syncStatus)
    .set({ lastSuccessAt: new Date() })
    .where(eq(syncStatus.source, source));
}

export interface SyncHealth {
  lastSuccessAt: Date | null;
  stale: boolean;
}

const STALE_AFTER_MS = 14 * 24 * 60 * 60 * 1000;

/** FR-038: stale when never-succeeded or the last success was 14+ days ago. */
export async function getSyncHealth(source: SyncSource): Promise<SyncHealth> {
  const [row] = await db
    .select({ lastSuccessAt: syncStatus.lastSuccessAt })
    .from(syncStatus)
    .where(eq(syncStatus.source, source))
    .limit(1);
  const lastSuccessAt = row?.lastSuccessAt ?? null;
  const stale =
    lastSuccessAt === null ||
    Date.now() - lastSuccessAt.getTime() > STALE_AFTER_MS;
  return { lastSuccessAt, stale };
}
