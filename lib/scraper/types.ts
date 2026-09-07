import type { Gender, SportName } from "@/config/school.config";

export interface ExternalGame {
  /** The external source's stable identifier for this game (FR-013/FR-014). */
  externalSourceId: string;
  opponent: string;
  /** ISO date string, e.g. "2026-09-20". */
  date: string;
  homeAway: "home" | "away";
}

/**
 * Boundary interface for "wherever the schedule data comes from." Kept
 * separate from the sync logic (sync.ts) so the sync/upsert/alert behavior
 * — the actually-specifiable, testable part of FR-013/014/015 — can be unit
 * and integration tested against a fake source, without depending on a
 * real external site's markup (research.md scope: MaxPreps per
 * docs/eng-review.md).
 */
export interface ExternalScheduleSource {
  fetchSchedule(input: {
    sport: SportName;
    gender: Gender;
    teamSourceUrl: string;
  }): Promise<ExternalGame[]>;
}
