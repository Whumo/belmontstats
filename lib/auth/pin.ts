import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { game } from "@/schema";
import { verifyPin } from "@/lib/auth/hash";
import { InvalidPinError } from "@/lib/errors";

/**
 * Verifies `pin` against `gameId`'s stored hash. No rate limiting here
 * (2026-09-07 founder direction, spec.md FR-007 amendment) — the 6-digit
 * code space is the code's only defense against guessing.
 *
 * A nonexistent `gameId` throws the same `InvalidPinError` as a wrong PIN
 * (never a distinct 404) — otherwise the response itself would let an
 * attacker enumerate which game IDs are real.
 */
export async function assertValidPin(
  gameId: string,
  pin: string,
): Promise<void> {
  const rows = await db.select().from(game).where(eq(game.id, gameId)).limit(1);
  const gameRow = rows[0];
  if (!gameRow || gameRow.pinRevoked || !verifyPin(pin, gameRow.pinHash)) {
    throw new InvalidPinError();
  }
}
