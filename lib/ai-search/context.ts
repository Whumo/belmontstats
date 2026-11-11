import { getTeamSchedule } from "@/lib/db/public-reads";
import { getCurrentTeamIds } from "@/lib/db/current-teams";
import { formatSportLabel } from "@/lib/game/labels";

/**
 * Builds a COMPACT season-summary fallback — used only when the model
 * doesn't call a tool for a specific athlete/team/game (a generic
 * question). This replaces the old buildSearchContext(), which
 * re-fetched and re-serialized the entire school's box scores/rollups
 * into every single prompt (the actual cause of the slowness/cost this
 * redesign exists to fix, per the source eng review's grounding). Cached
 * by lib/ai-search/cache.ts — this function is only called on a cache
 * miss.
 */
export async function buildFallbackSummary(): Promise<string> {
  const currentTeamIds = await getCurrentTeamIds();
  const lines: string[] = [];

  for (const teamId of currentTeamIds) {
    const schedule = await getTeamSchedule(teamId);
    if (!schedule) {
      continue;
    }
    const played = schedule.games.filter(
      (g) => g.teamScore !== null && g.opponentScore !== null,
    );
    const wins = played.filter((g) => g.teamScore! > g.opponentScore!).length;
    const losses = played.filter((g) => g.teamScore! < g.opponentScore!).length;
    const ties = played.length - wins - losses;
    lines.push(
      `${formatSportLabel(schedule.sport, schedule.gender)}: ${wins}-${losses}${ties > 0 ? `-${ties}` : ""} (${played.length} of ${schedule.games.length} games played)`,
    );
  }

  return lines.length > 0
    ? `Season summary (all teams):\n${lines.join("\n")}`
    : "No teams or games are recorded yet this season.";
}
