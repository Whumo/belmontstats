import { searchAthletesAndGames } from "@/lib/db/search";
import { getAthleteSeasonRollup } from "@/lib/rollup";
import { getTeamSchedule as fetchTeamSchedule } from "@/lib/db/public-reads";
import { formatSportLabel, formatStatusLabel } from "@/lib/game/labels";
import type { AthleteSeasonRollup } from "@/lib/rollup";
import type { TeamScheduleData } from "@/lib/db/public-reads";

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export const toolDefinitions: ToolDefinition[] = [
  {
    name: "getAthleteStats",
    description:
      "Look up season statistics for one or more athletes by name. Returns every matching athlete's full stat rollup — if the name is ambiguous (multiple real people share it), all matches are returned so you can disambiguate from the question's context.",
    parameters: {
      type: "object",
      properties: { name: { type: "string", description: "The athlete's name, as mentioned in the question." } },
      required: ["name"],
    },
  },
  {
    name: "getTeamSchedule",
    description:
      "Look up a team's schedule and record by sport/gender name (e.g. 'girls soccer', 'boys cross country').",
    parameters: {
      type: "object",
      properties: { name: { type: "string", description: "The team's sport and gender, as mentioned in the question." } },
      required: ["name"],
    },
  },
];

/**
 * Both tools resolve `name` via the same structured lookup
 * (searchAthletesAndGames) that powers instant suggestions — no
 * separate lookup mechanism, no preloaded name list (research.md #1,
 * #3 supersession note).
 */
export async function getAthleteStats(
  name: string,
): Promise<AthleteSeasonRollup[]> {
  const matches = await searchAthletesAndGames(name);
  const athleteIds = matches.filter((m) => m.kind === "athlete").map((m) => m.id);
  const rollups = await Promise.all(
    athleteIds.map((id) => getAthleteSeasonRollup(id)),
  );
  return rollups.filter((r): r is AthleteSeasonRollup => r !== null);
}

export async function getTeamSchedule(
  name: string,
): Promise<TeamScheduleData[]> {
  const matches = await searchAthletesAndGames(name);
  const teamIds = matches.filter((m) => m.kind === "team").map((m) => m.id);
  const schedules = await Promise.all(teamIds.map((id) => fetchTeamSchedule(id)));
  return schedules.filter((s): s is TeamScheduleData => s !== null);
}

/** Dispatches a tool call by name to its handler, for the Gemini round-trip loop in gemini.ts. */
export async function executeTool(
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const query = typeof args.name === "string" ? args.name : "";
  if (name === "getAthleteStats") {
    const rollups = await getAthleteStats(query);
    return rollups.map((r) => ({
      firstName: r.firstName,
      lastName: r.lastName,
      teams: r.teams.map((t) => ({
        sport: formatSportLabel(t.sport, t.gender),
        gamesPlayed: t.gamesPlayed,
        gamesRecorded: t.gamesRecorded,
        summary: t.summary,
      })),
    }));
  }
  if (name === "getTeamSchedule") {
    const schedules = await getTeamSchedule(query);
    return schedules.map((s) => ({
      team: formatSportLabel(s.sport, s.gender),
      roster: s.roster.map((r) => `${r.firstName} ${r.lastName}`),
      games: s.games.map((g) => ({
        opponent: g.opponent,
        date: g.date,
        homeAway: g.homeAway,
        status: formatStatusLabel(g.status),
        teamScore: g.teamScore,
        opponentScore: g.opponentScore,
      })),
    }));
  }
  return { error: `Unknown tool: ${name}` };
}
