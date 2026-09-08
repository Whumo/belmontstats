import { eq } from "drizzle-orm";
import { safeRevalidatePath } from "@/lib/cache/revalidate";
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

  const { sport, teamId } = await getGameContext(input.gameId);
  const shape = statShapeBySport[sport];
  const { table, rows } = buildStatRows(shape, input.gameId, input.stats);

  let result: SubmitBoxScoreResult;
  try {
    result = await runSubmissionTransaction(input, table, rows);
  } catch {
    try {
      result = await runSubmissionTransaction(input, table, rows);
    } catch {
      throw new TransactionAbortedError();
    }
  }

  // T045: on-demand ISR revalidation — the box-score page just changed,
  // and the team/home pages' status labels for this game may have too.
  safeRevalidatePath(`/box-score/${input.gameId}`);
  safeRevalidatePath(`/team/${teamId}`);
  safeRevalidatePath("/");

  return result;
}

async function getGameContext(
  gameId: string,
): Promise<{ sport: SportName; teamId: string }> {
  const rows = await db
    .select({ sport: team.sport, teamId: team.id })
    .from(game)
    .innerJoin(team, eq(game.teamId, team.id))
    .where(eq(game.id, gameId))
    .limit(1);
  const row = rows[0];
  if (!row) {
    throw new RecordNotFoundError("Game");
  }
  return { sport: row.sport as SportName, teamId: row.teamId };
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
