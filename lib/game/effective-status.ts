import { AUTO_SYNCED_SPORTS, type SportName } from "@/config/school.config";

export type GameStatus =
  | "scheduled"
  | "awaiting_stats"
  | "stats_submitted"
  | "corrected"
  | "final_score_only"
  | "no_data_available"
  | "stats_synced";

/**
 * data-model.md's state machine describes `scheduled → awaiting_stats` as
 * triggered by "the game date passes, no submission" — a fact about the
 * calendar, not an event any code path writes. Rather than a cron job
 * flipping the stored column, the effective status is computed at read
 * time: `scheduled` stays `scheduled` in the DB forever until a real
 * submission changes it, but displays as `awaiting_stats` once its date
 * has passed (FR-002/FR-014, SC-002's three played-game states).
 *
 * For the 4 auto-synced sports (swim & dive, cross country, indoor/
 * outdoor track — FR-027/028/031), a past-date `scheduled` game computes
 * to `no_data_available` instead (FR-034) — there's no crew fallback for
 * these sports, so "Stats pending" would be a lie (no one will ever
 * submit it). `final_score_only` and `stats_synced` are stored values
 * written by application code and pass through unchanged; they're never
 * computed from `scheduled`.
 */
export function getEffectiveGameStatus(
  status: GameStatus,
  date: string,
  sport: SportName,
): GameStatus {
  if (status === "scheduled" && date <= todayIso()) {
    return AUTO_SYNCED_SPORTS.has(sport) ? "no_data_available" : "awaiting_stats";
  }
  return status;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
