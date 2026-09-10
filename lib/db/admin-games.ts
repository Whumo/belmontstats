import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contributionRecord, game, team } from "@/schema";
import { generatePin, hashPin } from "@/lib/auth/hash";
import { formatSportLabel } from "@/lib/game/labels";
import {
  getEffectiveGameStatus,
  type GameStatus,
} from "@/lib/game/effective-status";
import type { SportName } from "@/config/school.config";
import { RecordNotFoundError } from "@/lib/errors";

export interface AdminGameRow {
  gameId: string;
  team: string;
  opponent: string;
  date: string;
  gameStatus: GameStatus;
}

/** T062 (US6): admin games-by-status view (contracts/admin-auth.md `GET /admin/games`). */
export async function getAdminGamesList(): Promise<AdminGameRow[]> {
  const rows = await db
    .select({
      gameId: game.id,
      opponent: game.opponent,
      date: game.date,
      gameStatus: game.gameStatus,
      sport: team.sport,
      gender: team.gender,
    })
    .from(game)
    .innerJoin(team, eq(game.teamId, team.id))
    .orderBy(game.date);

  return rows.map((r) => ({
    gameId: r.gameId,
    team: formatSportLabel(r.sport as SportName, r.gender),
    opponent: r.opponent,
    date: r.date,
    gameStatus: getEffectiveGameStatus(
      r.gameStatus,
      r.date,
      r.sport as SportName,
    ),
  }));
}

export interface RevokeAndReissueResult {
  gameId: string;
  newPin: string;
}

/**
 * T063 (US6, FR-008, contracts/admin-auth.md): revokes the old PIN and
 * immediately issues a working new one in one step — replacing `pin_hash`
 * already makes the old code stop matching, so nothing further needs to
 * flip `pin_revoked` back on. Audited as a "revoke" ContributionRecord
 * (ARCH-002), actor "admin" since there's no per-admin identity to log.
 */
export async function revokeAndReissuePin(
  gameId: string,
  ipAddress: string,
): Promise<RevokeAndReissueResult> {
  const newPin = generatePin();
  const newHash = hashPin(newPin);

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: game.id })
      .from(game)
      .where(eq(game.id, gameId))
      .limit(1);
    if (!existing) {
      throw new RecordNotFoundError("Game");
    }

    await tx
      .update(game)
      .set({ pinHash: newHash, pinRevoked: false })
      .where(eq(game.id, gameId));

    await tx.insert(contributionRecord).values({
      gameId,
      contributorName: "admin",
      action: "revoke",
      resource: gameId,
      ipAddress,
    });

    return { gameId, newPin };
  });
}
