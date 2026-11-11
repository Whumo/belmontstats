import { db } from "@/lib/db/client";
import {
  athlete,
  contributionRecord,
  game,
  gamePendingResult,
  gameStatCrossCountry,
  gameStatDiamond,
  gameStatDiving,
  gameStatGolf,
  gameStatInvasion,
  gameStatRugby,
  gameStatSwimming,
  gameStatTennis,
  gameStatTrackField,
  gameStatVolleyball,
  gameStatWrestling,
  rateLimitBucket,
  rosterEntry,
  searchCache,
  season,
  team,
} from "@/schema";

/** Deletes every table's rows in FK-safe order (TEST-014: each test gets a fresh DB). */
export async function resetDb(): Promise<void> {
  await db.delete(contributionRecord);
  await db.delete(gameStatInvasion);
  await db.delete(gameStatVolleyball);
  await db.delete(gameStatDiamond);
  await db.delete(gameStatCrossCountry);
  await db.delete(gameStatTrackField);
  await db.delete(gameStatSwimming);
  await db.delete(gameStatGolf);
  await db.delete(gameStatTennis);
  await db.delete(gameStatWrestling);
  await db.delete(gameStatRugby);
  await db.delete(gameStatDiving);
  await db.delete(gamePendingResult);
  await db.delete(rosterEntry);
  await db.delete(game);
  await db.delete(athlete);
  await db.delete(team);
  await db.delete(season);
  await db.delete(rateLimitBucket);
  await db.delete(searchCache);
}
