export type GameStatus =
  "scheduled" | "awaiting_stats" | "stats_submitted" | "corrected";

/**
 * data-model.md's state machine describes `scheduled → awaiting_stats` as
 * triggered by "the game date passes, no submission" — a fact about the
 * calendar, not an event any code path writes. Rather than a cron job
 * flipping the stored column, the effective status is computed at read
 * time: `scheduled` stays `scheduled` in the DB forever until a real
 * submission changes it, but displays as `awaiting_stats` once its date
 * has passed (FR-002/FR-014, SC-002's three played-game states).
 */
export function getEffectiveGameStatus(
  status: GameStatus,
  date: string,
): GameStatus {
  if (status === "scheduled" && date <= todayIso()) {
    return "awaiting_stats";
  }
  return status;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
