import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { athlete, game, rosterEntry, team } from "@/schema";
import {
  statShapeBySport,
  type SportName,
  type StatShape,
} from "@/config/school.config";

export interface EntryPageAthlete {
  id: string;
  firstName: string;
  lastName: string;
}

export interface EntryPageData {
  gameId: string;
  opponent: string;
  date: string;
  sport: SportName;
  shape: StatShape;
  roster: EntryPageAthlete[];
}

/** Read-side data for the PIN-gated entry form — never exposes pin_hash. */
export async function getEntryPageData(
  gameId: string,
): Promise<EntryPageData | null> {
  const rows = await db
    .select({
      opponent: game.opponent,
      date: game.date,
      sport: team.sport,
      teamId: team.id,
    })
    .from(game)
    .innerJoin(team, eq(game.teamId, team.id))
    .where(eq(game.id, gameId))
    .limit(1);

  const gameRow = rows[0];
  if (!gameRow) {
    return null;
  }

  const roster = await db
    .select({
      id: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
    })
    .from(rosterEntry)
    .innerJoin(athlete, eq(rosterEntry.athleteId, athlete.id))
    .where(eq(rosterEntry.teamId, gameRow.teamId));

  const sport = gameRow.sport as SportName;
  return {
    gameId,
    opponent: gameRow.opponent,
    date: gameRow.date,
    sport,
    shape: statShapeBySport[sport],
    roster,
  };
}
