import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { game, season, team } from "@/schema";
import { generatePin, hashPin } from "@/lib/auth/hash";
import {
  schoolConfig,
  resolveMaxPrepsUrl,
  NO_STAT_ENTRY_SPORTS,
  type Gender,
  type SportName,
} from "@/config/school.config";
import { maxPrepsSource } from "./maxpreps-source";
import { alertScraperFailure } from "./alert";
import type { ExternalGame, ExternalScheduleSource } from "./types";

export interface ScheduleSyncSummary {
  teamsProcessed: number;
  gamesProcessed: number;
}

/**
 * Syncs every configured sport/gender's schedule from the external source
 * (T023). A per-team failure is alerted (T024/FR-015) and does not stop
 * the rest of the run — one broken team page shouldn't take down every
 * other team's sync.
 */
export async function syncAllSchedules(
  source: ExternalScheduleSource = maxPrepsSource,
): Promise<ScheduleSyncSummary> {
  const summary: ScheduleSyncSummary = { teamsProcessed: 0, gamesProcessed: 0 };
  for (const offering of schoolConfig.sports) {
    for (const gender of offering.genders) {
      const teamSourceUrl = resolveMaxPrepsUrl(offering, gender);
      if (!teamSourceUrl) {
        continue; // not configured yet, or this gender has no MaxPreps page at all
      }
      const gamesProcessed = await syncTeamSchedule(
        source,
        offering.sport,
        gender,
        teamSourceUrl,
      );
      summary.teamsProcessed++;
      summary.gamesProcessed += gamesProcessed;
    }
  }
  return summary;
}

/**
 * Exported for direct per-team testing/resync, independent of
 * schoolConfig's URL list.
 *
 * T057 (US8 IRON RULE, eng-review Finding 2): the per-team fetch and
 * each game's upsert are now separate failure domains. Previously one
 * try/catch wrapped the whole `for` loop, so a single upsert throwing
 * (e.g. a unique-constraint race between two overlapping sync runs for
 * the same team) silently dropped every other game in that run. Each
 * upsert is now independently caught and alerted, matching the same
 * "one bad row doesn't block the rest" principle FR-021 already applies
 * to bulk roster import.
 */
export async function syncTeamSchedule(
  source: ExternalScheduleSource,
  sport: SportName,
  gender: Gender,
  teamSourceUrl: string,
): Promise<number> {
  const teamId = await findCurrentTeamId(sport, gender);
  if (!teamId) {
    return 0; // no team configured for the current season yet — not a failure
  }

  let externalGames;
  try {
    externalGames = await source.fetchSchedule({
      sport,
      gender,
      teamSourceUrl,
    });
  } catch (error) {
    alertScraperFailure({ sport, gender, error });
    return 0;
  }

  let processed = 0;
  for (const externalGame of externalGames) {
    try {
      await upsertGame(teamId, sport, externalGame);
      processed++;
    } catch (error) {
      alertScraperFailure({ sport, gender, error });
    }
  }
  return processed;
}

/** Exported for reuse by run-sync.ts (the SwimCloud/MileSplit stat pipeline) — same "current season's team" lookup. */
export async function findCurrentTeamId(
  sport: SportName,
  gender: Gender,
): Promise<string | null> {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db
    .select({ id: team.id })
    .from(team)
    .innerJoin(season, eq(team.seasonId, season.id))
    .where(
      and(
        eq(team.sport, sport),
        eq(team.gender, gender),
        lte(season.startDate, today),
        gte(season.endDate, today),
      ),
    )
    .limit(1);
  return rows[0]?.id ?? null;
}

/**
 * Creates a new Game (with a freshly generated PIN) or updates an existing
 * one's opponent/date/home-away/score when the external source changes
 * them post-sync (spec.md Edge Cases). Never touches `pin_hash` or
 * `pin_revoked` on an update — those belong to the stats-crew write path
 * and the admin, not the schedule sync.
 *
 * `gameStatus` auto-advances to `final_score_only` only for
 * `NO_STAT_ENTRY_SPORTS` (field hockey) once a score is present — FR-018
 * scopes that status to "field hockey games, and any MaxPreps-backfilled
 * historical game for OTHER sports" specifically. For every other sport's
 * current-season game, a score arriving here is just display data
 * alongside the normal scheduled → awaiting_stats → stats_submitted crew
 * flow — the crew is still expected to submit real per-athlete stats,
 * so this must NOT short-circuit that by flipping status early. The
 * historical backfill scripts (Phases 9-11) set `final_score_only`
 * directly themselves for their own sport scope, bypassing this function.
 */
async function upsertGame(
  teamId: string,
  sport: SportName,
  externalGame: ExternalGame,
): Promise<void> {
  const existing = await db
    .select({ id: game.id })
    .from(game)
    .where(eq(game.externalSourceId, externalGame.externalSourceId))
    .limit(1);

  const hasScore =
    externalGame.teamScore !== undefined &&
    externalGame.opponentScore !== undefined;
  const advanceToFinalScoreOnly = hasScore && NO_STAT_ENTRY_SPORTS.has(sport);

  if (existing[0]) {
    await db
      .update(game)
      .set({
        opponent: externalGame.opponent,
        date: externalGame.date,
        homeAway: externalGame.homeAway,
        // Never clears an already-recorded score: the source reporting a
        // result once and then omitting it later (e.g. a transient parse
        // gap) shouldn't erase real data.
        ...(externalGame.teamScore !== undefined && {
          teamScore: externalGame.teamScore,
        }),
        ...(externalGame.opponentScore !== undefined && {
          opponentScore: externalGame.opponentScore,
        }),
        ...(advanceToFinalScoreOnly && { gameStatus: "final_score_only" }),
      })
      .where(eq(game.id, existing[0].id));
    return;
  }

  // The plaintext PIN exists only here and in the admin revoke-pin response
  // (contracts/admin-auth.md) — it's never recoverable once hashed. The
  // admin games list (Phase 8) uses revoke-pin to issue/re-view a code for
  // a scraper-created game.
  await db.insert(game).values({
    teamId,
    opponent: externalGame.opponent,
    date: externalGame.date,
    homeAway: externalGame.homeAway,
    externalSourceId: externalGame.externalSourceId,
    pinHash: hashPin(generatePin()),
    gameStatus: advanceToFinalScoreOnly ? "final_score_only" : "scheduled",
    teamScore: externalGame.teamScore,
    opponentScore: externalGame.opponentScore,
  });
}
