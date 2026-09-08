import { db } from "@/lib/db/client";
import { athlete, team } from "@/schema";
import {
  getTeamSchedule,
  type TeamScheduleData,
  type TeamScheduleGame,
} from "@/lib/db/public-reads";
import { getBoxScoreStats, type BoxScoreStats } from "@/lib/db/box-score-read";
import { getAthleteSeasonRollup } from "@/lib/rollup";
import type { AthleteSeasonRollup } from "@/lib/rollup";
import { statShapeBySport } from "@/config/school.config";
import { formatSportLabel, formatStatusLabel } from "@/lib/game/labels";

export interface SearchContextEntry {
  text: string;
  sourceUrl: string;
}

/**
 * Builds the public-data-only context given to Gemini for one search
 * query (FR-020-022): every team's schedule/roster, every recorded game's
 * box score, and every athlete's season rollup — sourced from the same
 * read functions the public pages use, which already project out
 * pin_hash, admin session data, and ContributionRecord fields (FR-021).
 */
export async function buildSearchContext(): Promise<SearchContextEntry[]> {
  const teamRows = await db.select({ id: team.id }).from(team);
  const entries: SearchContextEntry[] = [];

  for (const t of teamRows) {
    const schedule = await getTeamSchedule(t.id);
    if (!schedule) {
      continue;
    }
    entries.push({
      text: formatTeamSchedule(schedule),
      sourceUrl: `/team/${t.id}`,
    });

    const shape = statShapeBySport[schedule.sport];
    for (const g of schedule.games) {
      if (g.status !== "stats_submitted" && g.status !== "corrected") {
        continue;
      }
      const stats = await getBoxScoreStats(shape, g.gameId);
      entries.push({
        text: formatBoxScore(schedule, g, stats),
        sourceUrl: `/box-score/${g.gameId}`,
      });
    }
  }

  const athleteRows = await db.select({ id: athlete.id }).from(athlete);
  for (const a of athleteRows) {
    const rollup = await getAthleteSeasonRollup(a.id);
    if (rollup && rollup.teams.length > 0) {
      entries.push({
        text: formatAthleteRollup(rollup),
        sourceUrl: `/athlete/${a.id}`,
      });
    }
  }

  return entries;
}

function formatTeamSchedule(schedule: TeamScheduleData): string {
  const lines = schedule.games.map(
    (g) =>
      `- ${g.date} vs ${g.opponent} (${g.homeAway}): ${formatStatusLabel(g.status)}`,
  );
  const roster =
    schedule.roster.map((r) => `${r.firstName} ${r.lastName}`).join(", ") ||
    "none yet";
  return [
    `Team: ${formatSportLabel(schedule.sport, schedule.gender)}`,
    `Roster: ${roster}`,
    "Schedule:",
    ...(lines.length > 0 ? lines : ["  (no games scheduled yet)"]),
  ].join("\n");
}

function formatBoxScore(
  schedule: TeamScheduleData,
  g: TeamScheduleGame,
  stats: BoxScoreStats,
): string {
  const header = `Box score: ${formatSportLabel(schedule.sport, schedule.gender)} vs ${g.opponent} on ${g.date}`;
  if (stats.rows.length === 0) {
    return `${header}\n(no statistics recorded)`;
  }

  if (stats.kind === "flat") {
    const lines = stats.rows.map((r) => {
      const fields = Object.entries(r)
        .filter(([k]) => !["athleteId", "firstName", "lastName"].includes(k))
        .map(([k, v]) => `${k}=${v}`)
        .join(", ");
      return `- ${r.firstName} ${r.lastName}: ${fields}`;
    });
    return [header, ...lines].join("\n");
  }

  if (stats.kind === "tennis") {
    const lines = stats.rows.map(
      (r) =>
        `- ${r.firstName} ${r.lastName}: ${r.matchResult}, sets ${r.setsWon}-${r.setsLost}`,
    );
    return [header, ...lines].join("\n");
  }

  if (stats.kind === "wrestling") {
    const lines = stats.rows.map(
      (r) =>
        `- ${r.firstName} ${r.lastName}: ${r.weightClass}lb, ${r.result}${r.method ? ` (${r.method})` : ""}`,
    );
    return [header, ...lines].join("\n");
  }

  const lines = stats.rows.flatMap((r) =>
    r.events.map(
      (e) =>
        `- ${r.firstName} ${r.lastName}, ${e.eventName}: ${e.resultValue}${e.place ? ` (place ${e.place})` : ""}`,
    ),
  );
  return [header, ...lines].join("\n");
}

function formatAthleteRollup(rollup: AthleteSeasonRollup): string {
  const lines = rollup.teams.map((t) => {
    const label = formatSportLabel(t.sport, t.gender);
    const progress = `(${t.gamesRecorded} of ${t.gamesPlayed} games recorded)`;
    if (t.summary.kind === "totals") {
      const totals = Object.entries(t.summary.totals)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ");
      return `  ${label}: ${totals} ${progress}`;
    }
    if (t.summary.kind === "record") {
      const sets =
        t.summary.setsWon !== undefined
          ? `, sets ${t.summary.setsWon}-${t.summary.setsLost}`
          : "";
      return `  ${label}: ${t.summary.wins}-${t.summary.losses}${sets} ${progress}`;
    }
    const events = t.summary.entries
      .map((e) => `${e.eventName ?? "race"} ${e.resultValue}`)
      .join("; ");
    return `  ${label}: ${events || "no results yet"} ${progress}`;
  });
  return [
    `Athlete: ${rollup.firstName} ${rollup.lastName}`,
    `Overall: ${rollup.gamesRecorded} of ${rollup.gamesPlayed} games recorded this season`,
    ...lines,
  ].join("\n");
}
