import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { athlete, game, team } from "@/schema";
import { gameStatInvasion } from "@/schema/stats/invasion";
import { gameStatVolleyball } from "@/schema/stats/volleyball";
import { gameStatDiamond } from "@/schema/stats/diamond";
import { gameStatCrossCountry } from "@/schema/stats/cross-country";
import { gameStatTrackField } from "@/schema/stats/track-field";
import { gameStatSwimming } from "@/schema/stats/swimming";
import { gameStatGolf } from "@/schema/stats/golf";
import { gameStatTennis } from "@/schema/stats/tennis";
import { gameStatWrestling } from "@/schema/stats/wrestling";
import {
  statShapeBySport,
  type Gender,
  type SportName,
  type StatShape,
} from "@/config/school.config";
import {
  getEffectiveGameStatus,
  type GameStatus,
} from "@/lib/game/effective-status";

export interface BoxScoreMeta {
  gameId: string;
  opponent: string;
  date: string;
  homeAway: "home" | "away";
  sport: SportName;
  gender: Gender;
  shape: StatShape;
  status: GameStatus;
}

export async function getBoxScoreMeta(
  gameId: string,
): Promise<BoxScoreMeta | null> {
  const rows = await db
    .select({
      opponent: game.opponent,
      date: game.date,
      homeAway: game.homeAway,
      gameStatus: game.gameStatus,
      sport: team.sport,
      gender: team.gender,
    })
    .from(game)
    .innerJoin(team, eq(game.teamId, team.id))
    .where(eq(game.id, gameId))
    .limit(1);
  const row = rows[0];
  if (!row) {
    return null;
  }
  const sport = row.sport as SportName;
  return {
    gameId,
    gender: row.gender,
    opponent: row.opponent,
    date: row.date,
    homeAway: row.homeAway,
    sport,
    shape: statShapeBySport[sport],
    status: getEffectiveGameStatus(row.gameStatus, row.date),
  };
}

export interface AthleteName {
  athleteId: string;
  firstName: string;
  lastName: string;
}

export type FlatAthleteStats = AthleteName & Record<string, string | number>;

export interface AthleteEvent {
  eventName: string;
  resultType?: "time" | "distance";
  resultValue: number;
  place: number | null;
}

export interface EventAthleteStats extends AthleteName {
  events: AthleteEvent[];
}

async function selectInvasion(gameId: string): Promise<FlatAthleteStats[]> {
  return db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      goals: gameStatInvasion.goals,
      assists: gameStatInvasion.assists,
      shots: gameStatInvasion.shots,
      saves: gameStatInvasion.saves,
    })
    .from(gameStatInvasion)
    .innerJoin(athlete, eq(gameStatInvasion.athleteId, athlete.id))
    .where(eq(gameStatInvasion.gameId, gameId));
}

async function selectVolleyball(gameId: string): Promise<FlatAthleteStats[]> {
  return db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      kills: gameStatVolleyball.kills,
      assists: gameStatVolleyball.assists,
      digs: gameStatVolleyball.digs,
      aces: gameStatVolleyball.aces,
      blocks: gameStatVolleyball.blocks,
    })
    .from(gameStatVolleyball)
    .innerJoin(athlete, eq(gameStatVolleyball.athleteId, athlete.id))
    .where(eq(gameStatVolleyball.gameId, gameId));
}

async function selectDiamond(gameId: string): Promise<FlatAthleteStats[]> {
  return db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      atBats: gameStatDiamond.atBats,
      hits: gameStatDiamond.hits,
      runs: gameStatDiamond.runs,
      rbis: gameStatDiamond.rbis,
      walks: gameStatDiamond.walks,
      strikeouts: gameStatDiamond.strikeouts,
    })
    .from(gameStatDiamond)
    .innerJoin(athlete, eq(gameStatDiamond.athleteId, athlete.id))
    .where(eq(gameStatDiamond.gameId, gameId));
}

async function selectGolf(gameId: string): Promise<FlatAthleteStats[]> {
  return db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      strokes: gameStatGolf.strokes,
      parRelative: gameStatGolf.parRelative,
    })
    .from(gameStatGolf)
    .innerJoin(athlete, eq(gameStatGolf.athleteId, athlete.id))
    .where(eq(gameStatGolf.gameId, gameId));
}

async function selectCrossCountry(gameId: string): Promise<FlatAthleteStats[]> {
  const rows = await db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      timeSeconds: gameStatCrossCountry.timeSeconds,
      place: gameStatCrossCountry.place,
    })
    .from(gameStatCrossCountry)
    .innerJoin(athlete, eq(gameStatCrossCountry.athleteId, athlete.id))
    .where(eq(gameStatCrossCountry.gameId, gameId));
  return rows.map((r) => ({ ...r, place: r.place ?? 0 }));
}

async function selectTennis(
  gameId: string,
): Promise<
  (AthleteName & { setsWon: number; setsLost: number; matchResult: string })[]
> {
  return db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      setsWon: gameStatTennis.setsWon,
      setsLost: gameStatTennis.setsLost,
      matchResult: gameStatTennis.matchResult,
    })
    .from(gameStatTennis)
    .innerJoin(athlete, eq(gameStatTennis.athleteId, athlete.id))
    .where(eq(gameStatTennis.gameId, gameId));
}

async function selectWrestling(gameId: string): Promise<
  (AthleteName & {
    weightClass: number;
    result: string;
    method: string | null;
  })[]
> {
  return db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      weightClass: gameStatWrestling.weightClass,
      result: gameStatWrestling.result,
      method: gameStatWrestling.method,
    })
    .from(gameStatWrestling)
    .innerJoin(athlete, eq(gameStatWrestling.athleteId, athlete.id))
    .where(eq(gameStatWrestling.gameId, gameId));
}

function groupEvents<T extends { resultType?: "time" | "distance" }>(
  rows: (AthleteName & {
    eventName: string;
    resultValue: number;
    place: number | null;
  } & T)[],
): EventAthleteStats[] {
  const byAthlete = new Map<string, EventAthleteStats>();
  for (const row of rows) {
    const existing = byAthlete.get(row.athleteId);
    const event: AthleteEvent = {
      eventName: row.eventName,
      resultType: row.resultType,
      resultValue: row.resultValue,
      place: row.place,
    };
    if (existing) {
      existing.events.push(event);
    } else {
      byAthlete.set(row.athleteId, {
        athleteId: row.athleteId,
        firstName: row.firstName,
        lastName: row.lastName,
        events: [event],
      });
    }
  }
  return [...byAthlete.values()];
}

async function selectTrackField(gameId: string): Promise<EventAthleteStats[]> {
  const rows = await db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      eventName: gameStatTrackField.eventName,
      resultType: gameStatTrackField.resultType,
      resultValue: gameStatTrackField.resultValue,
      place: gameStatTrackField.place,
    })
    .from(gameStatTrackField)
    .innerJoin(athlete, eq(gameStatTrackField.athleteId, athlete.id))
    .where(eq(gameStatTrackField.gameId, gameId));
  return groupEvents(rows);
}

async function selectSwimming(gameId: string): Promise<EventAthleteStats[]> {
  const rows = await db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      eventName: gameStatSwimming.eventName,
      resultValue: gameStatSwimming.timeSeconds,
      place: gameStatSwimming.place,
    })
    .from(gameStatSwimming)
    .innerJoin(athlete, eq(gameStatSwimming.athleteId, athlete.id))
    .where(eq(gameStatSwimming.gameId, gameId));
  return groupEvents(rows);
}

export type BoxScoreStats =
  | { kind: "flat"; rows: FlatAthleteStats[] }
  | { kind: "events"; rows: EventAthleteStats[] }
  | { kind: "tennis"; rows: Awaited<ReturnType<typeof selectTennis>> }
  | { kind: "wrestling"; rows: Awaited<ReturnType<typeof selectWrestling>> };

/** Fetches the recorded stat rows for a game, shaped per its sport (data-model.md's typed per-sport tables). */
export async function getBoxScoreStats(
  shape: StatShape,
  gameId: string,
): Promise<BoxScoreStats> {
  switch (shape) {
    case "invasion":
      return { kind: "flat", rows: await selectInvasion(gameId) };
    case "volleyball":
      return { kind: "flat", rows: await selectVolleyball(gameId) };
    case "diamond":
      return { kind: "flat", rows: await selectDiamond(gameId) };
    case "golf":
      return { kind: "flat", rows: await selectGolf(gameId) };
    case "crossCountry":
      return { kind: "flat", rows: await selectCrossCountry(gameId) };
    case "tennis":
      return { kind: "tennis", rows: await selectTennis(gameId) };
    case "wrestling":
      return { kind: "wrestling", rows: await selectWrestling(gameId) };
    case "trackAndField":
      return { kind: "events", rows: await selectTrackField(gameId) };
    case "swimming":
      return { kind: "events", rows: await selectSwimming(gameId) };
  }
}
