import { db } from "@/lib/db/client";
import { athlete, game, rosterEntry, season, team } from "@/schema";
import { hashPin } from "@/lib/auth/hash";
import type { Gender, SportName } from "@/config/school.config";

type GameStatus =
  "scheduled" | "awaiting_stats" | "stats_submitted" | "corrected";

export async function seedGame(options: {
  sport: SportName;
  gender: Gender;
  pin?: string;
  gameStatus?: GameStatus;
  pinRevoked?: boolean;
}): Promise<{ gameId: string; teamId: string; pin: string }> {
  const pin = options.pin ?? "123456";
  const [seasonRow] = await db
    .insert(season)
    .values({
      label: "Test Season",
      startDate: "2020-01-01",
      endDate: "2099-12-31",
    })
    .returning();
  const [teamRow] = await db
    .insert(team)
    .values({
      sport: options.sport,
      gender: options.gender,
      seasonId: seasonRow!.id,
    })
    .returning();
  const [gameRow] = await db
    .insert(game)
    .values({
      teamId: teamRow!.id,
      opponent: "Test Opponent",
      date: "2026-09-20",
      homeAway: "home",
      pinHash: hashPin(pin),
      pinRevoked: options.pinRevoked ?? false,
      gameStatus: options.gameStatus ?? "scheduled",
    })
    .returning();
  return { gameId: gameRow!.id, teamId: teamRow!.id, pin };
}

export async function seedAthlete(
  teamId: string,
  overrides?: { firstName?: string; lastName?: string },
): Promise<string> {
  const [athleteRow] = await db
    .insert(athlete)
    .values({
      firstName: overrides?.firstName ?? "Jane",
      lastName: overrides?.lastName ?? "Doe",
    })
    .returning();
  await db.insert(rosterEntry).values({ athleteId: athleteRow!.id, teamId });
  return athleteRow!.id;
}
