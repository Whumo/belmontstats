import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contributionRecord, game, team } from "@/schema";
import { statShapeBySport, type SportName } from "@/config/school.config";
import {
  EmptySubmissionError,
  RecordNotFoundError,
  TransactionAbortedError,
} from "@/lib/errors";
import {
  buildStatRows,
  type StatSubmissionInput,
  type StatTable,
} from "./stat-shapes";

export interface SubmitBoxScoreInput {
  gameId: string;
  contributorName: string;
  stats: StatSubmissionInput[];
  ipAddress: string;
}

export interface SubmitBoxScoreResult {
  gameId: string;
  gameStatus: "stats_submitted" | "corrected";
  contributionId: string;
}

/**
 * Box-score write path (FR-005–FR-012, FR-016, FR-027). All per-sport stat
 * rows plus the game_status update plus the audit record are written in
 * one short transaction (ARCH-005/006) — either the whole submission
 * lands or none of it does. "Edit" and "submit" are the same operation:
 * existing stat rows for the game are fully replaced (delete + insert),
 * which is also what makes a duplicate/double-clicked request idempotent
 * (FR-011) — replaying the same rows twice leaves the same final state.
 */
export async function submitBoxScore(
  input: SubmitBoxScoreInput,
): Promise<SubmitBoxScoreResult> {
  if (input.stats.length === 0) {
    throw new EmptySubmissionError();
  }

  const sport = await getGameSport(input.gameId);
  const shape = statShapeBySport[sport];
  const { table, rows } = buildStatRows(shape, input.gameId, input.stats);

  try {
    return await runSubmissionTransaction(input, table, rows);
  } catch {
    try {
      return await runSubmissionTransaction(input, table, rows);
    } catch {
      throw new TransactionAbortedError();
    }
  }
}

async function getGameSport(gameId: string): Promise<SportName> {
  const rows = await db
    .select({ sport: team.sport })
    .from(game)
    .innerJoin(team, eq(game.teamId, team.id))
    .where(eq(game.id, gameId))
    .limit(1);
  const sport = rows[0]?.sport;
  if (!sport) {
    throw new RecordNotFoundError("Game");
  }
  return sport as SportName;
}

async function runSubmissionTransaction(
  input: SubmitBoxScoreInput,
  table: StatTable,
  rows: Record<string, unknown>[],
): Promise<SubmitBoxScoreResult> {
  return db.transaction(async (tx) => {
    const [currentGame] = await tx
      .select({ gameStatus: game.gameStatus })
      .from(game)
      .where(eq(game.id, input.gameId))
      .limit(1);
    const isEdit =
      currentGame?.gameStatus === "stats_submitted" ||
      currentGame?.gameStatus === "corrected";
    const newStatus = isEdit ? "corrected" : "stats_submitted";

    await tx.delete(table).where(eq(table.gameId, input.gameId));
    if (rows.length > 0) {
      // `rows` is shaped correctly for whichever table `buildStatRows` chose
      // (lib/db/stat-shapes.ts) — the cast just bridges the union-table type
      // Drizzle can't narrow generically across `StatTable`.
      await tx.insert(table).values(rows as never[]);
    }

    await tx
      .update(game)
      .set({ gameStatus: newStatus })
      .where(eq(game.id, input.gameId));

    const [contribution] = await tx
      .insert(contributionRecord)
      .values({
        gameId: input.gameId,
        contributorName: input.contributorName,
        action: isEdit ? "edit" : "submit",
        resource: input.gameId,
        ipAddress: input.ipAddress,
      })
      .returning({ id: contributionRecord.id });

    return {
      gameId: input.gameId,
      gameStatus: newStatus,
      contributionId: contribution!.id,
    };
  });
}
