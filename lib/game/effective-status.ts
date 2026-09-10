import {
  AUTO_SYNCED_SPORTS,
  NO_STAT_ENTRY_SPORTS,
  type SportName,
} from "@/config/school.config";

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
 * Two sport categories branch away from that default once the date
 * passes: the 4 auto-synced sports (swim & dive, cross country, indoor/
 * outdoor track — FR-027/028/031) compute to `no_data_available` instead
 * (FR-034) — there's no crew fallback for these sports, so "Stats
 * pending" would be a lie. Field hockey (FR-006, FR-018) computes to
 * `final_score_only` instead — it never gets a box score at all, ever.
 * `final_score_only` and `stats_synced` are also stored values written
 * directly by application code (the MaxPreps historical backfill, the
 * stat-sync pipeline) and pass through unchanged in that case.
 */
export function getEffectiveGameStatus(
  status: GameStatus,
  date: string,
  sport: SportName,
): GameStatus {
  if (status === "scheduled" && date <= todayIso()) {
    if (AUTO_SYNCED_SPORTS.has(sport)) {
      return "no_data_available";
    }
    if (NO_STAT_ENTRY_SPORTS.has(sport)) {
      return "final_score_only";
    }
    return "awaiting_stats";
  }
  return status;
}

/**
 * Whether a game's PIN-protected stat-entry flow (crew's initial
 * submission, or FR-047's synced-game correction) should ever be offered
 * for its current effective status. `no_data_available` and
 * `final_score_only` are both permanent, no-entry states (T015).
 */
export function canEnterStats(status: GameStatus): boolean {
  return status !== "no_data_available" && status !== "final_score_only";
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
