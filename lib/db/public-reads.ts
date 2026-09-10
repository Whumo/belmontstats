import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { athlete, game, rosterEntry, team } from "@/schema";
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

export interface TeamListing {
  teamId: string;
  sport: SportName;
  gender: Gender;
}

/** Teams index page: every team, so every team page is reachable without knowing its URL. */
export async function getAllTeams(): Promise<TeamListing[]> {
  const rows = await db
    .select({ teamId: team.id, sport: team.sport, gender: team.gender })
    .from(team)
    .orderBy(team.sport, team.gender);

  return rows.map((r) => ({
    teamId: r.teamId,
    sport: r.sport as SportName,
    gender: r.gender,
  }));
}

export interface TeamScheduleGame {
  gameId: string;
  opponent: string;
  date: string;
  homeAway: "home" | "away";
  status: GameStatus;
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
    })),
    roster,
  };
}
