import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { athlete, game, rosterEntry, season, team } from "@/schema";
import {
  getEffectiveGameStatus,
  type GameStatus,
} from "@/lib/game/effective-status";
import type { Gender, SportName } from "@/config/school.config";

export interface TodayGame {
  gameId: string;
  teamId: string;
  sport: SportName;
  gender: Gender;
  opponent: string;
  homeAway: "home" | "away";
  status: GameStatus;
}

/** Home page: today's games across every team. */
export async function getTodaysGames(): Promise<TodayGame[]> {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db
    .select({
      gameId: game.id,
      teamId: team.id,
      sport: team.sport,
      gender: team.gender,
      opponent: game.opponent,
      homeAway: game.homeAway,
      gameStatus: game.gameStatus,
      date: game.date,
    })
    .from(game)
    .innerJoin(team, eq(game.teamId, team.id))
    .where(eq(game.date, today));

  return rows.map((r) => ({
    gameId: r.gameId,
    teamId: r.teamId,
    sport: r.sport as SportName,
    gender: r.gender,
    opponent: r.opponent,
    homeAway: r.homeAway,
    status: getEffectiveGameStatus(r.gameStatus, r.date, r.sport as SportName),
  }));
}

export type SeasonType = "fall" | "winter" | "spring";

export interface TeamListing {
  teamId: string;
  sport: SportName;
  gender: Gender;
  seasonType: SeasonType;
  seasonLabel: string;
}

/**
 * Teams index page: every team, grouped under its season heading (FR-001,
 * User Story 1's own Independent Test) — every team page is also
 * reachable from here without knowing its URL.
 */
export async function getAllTeams(): Promise<TeamListing[]> {
  const rows = await db
    .select({
      teamId: team.id,
      sport: team.sport,
      gender: team.gender,
      seasonType: season.seasonType,
      seasonLabel: season.label,
      seasonStart: season.startDate,
    })
    .from(team)
    .innerJoin(season, eq(team.seasonId, season.id))
    .orderBy(asc(season.startDate), team.sport, team.gender);

  return rows.map((r) => ({
    teamId: r.teamId,
    sport: r.sport as SportName,
    gender: r.gender,
    seasonType: r.seasonType,
    seasonLabel: r.seasonLabel,
  }));
}

export interface TeamScheduleGame {
  gameId: string;
  opponent: string;
  date: string;
  homeAway: "home" | "away";
  status: GameStatus;
  teamScore: number | null;
  opponentScore: number | null;
}

export interface TeamScheduleData {
  teamId: string;
  sport: SportName;
  gender: Gender;
  games: TeamScheduleGame[];
  roster: { id: string; firstName: string; lastName: string }[];
}

/** Team page: FR-001 schedule + roster, empty-state-friendly (Acceptance Scenario 4). */
export async function getTeamSchedule(
  teamId: string,
): Promise<TeamScheduleData | null> {
  const teamRows = await db
    .select()
    .from(team)
    .where(eq(team.id, teamId))
    .limit(1);
  const teamRow = teamRows[0];
  if (!teamRow) {
    return null;
  }

  const gameRows = await db
    .select()
    .from(game)
    .where(eq(game.teamId, teamId))
    .orderBy(game.date);
  const roster = await db
    .select({
      id: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
    })
    .from(rosterEntry)
    .innerJoin(athlete, eq(rosterEntry.athleteId, athlete.id))
    .where(eq(rosterEntry.teamId, teamId));

  return {
    teamId,
    sport: teamRow.sport as SportName,
    gender: teamRow.gender,
    games: gameRows.map((g) => ({
      gameId: g.id,
      opponent: g.opponent,
      date: g.date,
      homeAway: g.homeAway,
      status: getEffectiveGameStatus(
        g.gameStatus,
        g.date,
        teamRow.sport as SportName,
      ),
      teamScore: g.teamScore,
      opponentScore: g.opponentScore,
    })),
    roster,
  };
}
