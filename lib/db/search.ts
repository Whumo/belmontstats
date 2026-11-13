import { and, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { athlete, game, season, team } from "@/schema";
import { formatOpponentName, formatSportLabel } from "@/lib/game/labels";
import { getCurrentTeamIds } from "@/lib/db/current-teams";
import type { Gender, SportName } from "@/config/school.config";

export interface SearchResult {
  kind: "athlete" | "team" | "game";
  id: string;
  label: string;
  url: string;
}

const MAX_RESULTS = 5;

/**
 * Structured lookup (003-v3-roadmap/search-architecture FR-001/FR-010):
 * ILIKE substring match across athlete names, team labels, and game
 * opponents — zero LLM calls, capped at 5 results total. At this
 * school's data scale (a few hundred rows), a plain substring match
 * needs no trigram index or fuzzy matching (research.md #4).
 */
export async function searchAthletesAndGames(
  query: string,
): Promise<SearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length === 0) {
    return [];
  }
  const pattern = `%${trimmed}%`;

  const [athleteRows, teamRows, gameRows, currentTeamIds] = await Promise.all([
    db
      .select({ id: athlete.id, firstName: athlete.firstName, lastName: athlete.lastName })
      .from(athlete)
      .where(
        or(
          ilike(athlete.firstName, pattern),
          ilike(athlete.lastName, pattern),
          ilike(sql`${athlete.firstName} || ' ' || ${athlete.lastName}`, pattern),
        ),
      )
      .limit(MAX_RESULTS),
    db
      .select({
        id: team.id,
        sport: team.sport,
        gender: team.gender,
        seasonLabel: season.label,
      })
      .from(team)
      .innerJoin(season, sql`${team.seasonId} = ${season.id}`),
    db
      .select({
        id: game.id,
        opponent: game.opponent,
        date: game.date,
        homeAway: game.homeAway,
        sport: team.sport,
        gender: team.gender,
      })
      .from(game)
      .innerJoin(team, eq(game.teamId, team.id))
      .where(and(ilike(game.opponent, pattern), isNull(game.deletedAt)))
      .limit(MAX_RESULTS),
    getCurrentTeamIds(),
  ]);

  const results: SearchResult[] = [];

  for (const a of athleteRows) {
    results.push({
      kind: "athlete",
      id: a.id,
      label: `${a.firstName} ${a.lastName}`,
      url: `/athlete/${a.id}`,
    });
  }

  const lowerQuery = trimmed.toLowerCase();
  for (const t of teamRows) {
    if (!currentTeamIds.has(t.id)) {
      continue; // an older season's Team row for the same sport/gender
    }
    const label = formatSportLabel(t.sport as SportName, t.gender as Gender);
    if (label.toLowerCase().includes(lowerQuery)) {
      results.push({
        kind: "team",
        id: t.id,
        label: `${label} (${t.seasonLabel})`,
        url: `/team/${t.id}`,
      });
    }
  }

  for (const g of gameRows) {
    const sportLabel = formatSportLabel(g.sport as SportName, g.gender as Gender);
    const matchupPrefix = g.homeAway === "away" ? "@" : "vs.";
    const opponentLabel = formatOpponentName(g.opponent);
    results.push({
      kind: "game",
      id: g.id,
      label: `${sportLabel} ${matchupPrefix} ${opponentLabel} (${g.date})`,
      url: `/box-score/${g.id}`,
    });
  }

  return results.slice(0, MAX_RESULTS);
}
