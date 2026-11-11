import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { searchCache } from "@/schema";

const SUMMARY_KEY = "season-summary";
const MAX_AGE_MS = 60 * 60 * 1000; // 1 hour, resolved in /speckit-clarify (FR-008/SC-004)

/** Returns the cached fallback summary if present and fresh; null otherwise (caller rebuilds). */
export async function getCachedSummary(): Promise<string | null> {
  const [row] = await db
    .select({ content: searchCache.content, updatedAt: searchCache.updatedAt })
    .from(searchCache)
    .where(eq(searchCache.key, SUMMARY_KEY))
    .limit(1);
  if (!row) {
    return null;
  }
  const age = Date.now() - row.updatedAt.getTime();
  return age <= MAX_AGE_MS ? row.content : null;
}

/** Atomic upsert, mirroring lib/auth/rate-limit.ts's pattern for the same stateless-serverless constraint. */
export async function setCachedSummary(content: string): Promise<void> {
  await db
    .insert(searchCache)
    .values({ key: SUMMARY_KEY, content })
    .onConflictDoUpdate({
      target: searchCache.key,
      set: { content, updatedAt: sql`now()` },
    });
}

/** Called from both stat-write paths (entry API and stat-sync) so the next question rebuilds fresh data. */
export async function invalidateSummaryCache(): Promise<void> {
  await db.delete(searchCache).where(eq(searchCache.key, SUMMARY_KEY));
}
