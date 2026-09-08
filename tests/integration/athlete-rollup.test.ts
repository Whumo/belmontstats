import { beforeEach, describe, expect, it } from "vitest";
import { submitBoxScore } from "@/lib/db/box-score";
import { getAthleteSeasonRollup } from "@/lib/rollup";
import { resetDb } from "../helpers/db";
import { addToRoster, seedAthlete, seedGame } from "../helpers/seed";

describe("getAthleteSeasonRollup", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("single-sport: aggregates stats across both of a team's recorded games", async () => {
    const g1 = await seedGame({
      sport: "soccer",
      gender: "girls",
      gameStatus: "awaiting_stats",
    });
    const athleteId = await seedAthlete(g1.teamId, {
      firstName: "Jane",
      lastName: "Doe",
    });
    const g2 = await seedGame({
      sport: "soccer",
      gender: "girls",
      teamId: g1.teamId,
      gameStatus: "awaiting_stats",
      opponent: "Second Opponent",
    });

    await submitBoxScore({
      gameId: g1.gameId,
      contributorName: "Coach",
      stats: [
        { athleteId, statFields: { goals: 2, assists: 1, shots: 5, saves: 0 } },
      ],
      ipAddress: "127.0.0.1",
    });
    await submitBoxScore({
      gameId: g2.gameId,
      contributorName: "Coach",
      stats: [
        { athleteId, statFields: { goals: 1, assists: 0, shots: 3, saves: 0 } },
      ],
      ipAddress: "127.0.0.1",
    });

    const rollup = await getAthleteSeasonRollup(athleteId);
    expect(rollup).not.toBeNull();
    expect(rollup!.gamesPlayed).toBe(2);
    expect(rollup!.gamesRecorded).toBe(2);
    expect(rollup!.teams).toHaveLength(1);
    expect(rollup!.teams[0]!.summary).toEqual({
      kind: "totals",
      totals: { goals: 3, assists: 1, shots: 8, saves: 0 },
    });
  });

  it("multi-sport: attributes each sport's stats to its own team on one profile", async () => {
    const soccerGame = await seedGame({
      sport: "soccer",
      gender: "girls",
      gameStatus: "awaiting_stats",
    });
    const athleteId = await seedAthlete(soccerGame.teamId, {
      firstName: "Alex",
      lastName: "Multi",
    });
    const trackGame = await seedGame({
      sport: "track_and_field",
      gender: "girls",
      gameStatus: "awaiting_stats",
    });
    await addToRoster(athleteId, trackGame.teamId);

    await submitBoxScore({
      gameId: soccerGame.gameId,
      contributorName: "Coach",
      stats: [
        { athleteId, statFields: { goals: 1, assists: 0, shots: 2, saves: 0 } },
      ],
      ipAddress: "127.0.0.1",
    });
    await submitBoxScore({
      gameId: trackGame.gameId,
      contributorName: "Coach",
      stats: [
        {
          athleteId,
          statFields: {
            events: [
              { eventName: "100m", resultType: "time", resultValue: 12.5 },
            ],
          },
        },
      ],
      ipAddress: "127.0.0.1",
    });

    const rollup = await getAthleteSeasonRollup(athleteId);
    expect(rollup).not.toBeNull();
    expect(rollup!.teams).toHaveLength(2);
    expect(rollup!.gamesPlayed).toBe(2);
    expect(rollup!.gamesRecorded).toBe(2);

    const soccer = rollup!.teams.find((t) => t.sport === "soccer");
    const track = rollup!.teams.find((t) => t.sport === "track_and_field");
    expect(soccer?.summary).toEqual({
      kind: "totals",
      totals: { goals: 1, assists: 0, shots: 2, saves: 0 },
    });
    expect(track?.summary.kind).toBe("log");
  });

  it("partial season: states the true X-of-Y rather than presenting a partial record as complete", async () => {
    const g1 = await seedGame({
      sport: "softball",
      gender: "girls",
      gameStatus: "awaiting_stats",
    });
    const athleteId = await seedAthlete(g1.teamId, {
      firstName: "Sam",
      lastName: "Partial",
    });
    // A second game for the same team has been played, but stats were never
    // submitted for it — it must still count toward gamesPlayed.
    await seedGame({
      sport: "softball",
      gender: "girls",
      teamId: g1.teamId,
      gameStatus: "awaiting_stats",
      opponent: "Unrecorded Opponent",
    });

    await submitBoxScore({
      gameId: g1.gameId,
      contributorName: "Coach",
      stats: [{ athleteId, statFields: { atBats: 3, hits: 1 } }],
      ipAddress: "127.0.0.1",
    });

    const rollup = await getAthleteSeasonRollup(athleteId);
    expect(rollup).not.toBeNull();
    expect(rollup!.gamesPlayed).toBe(2);
    expect(rollup!.gamesRecorded).toBe(1);
  });

  it("returns null for an athlete that doesn't exist", async () => {
    const rollup = await getAthleteSeasonRollup(
      "00000000-0000-0000-0000-000000000000",
    );
    expect(rollup).toBeNull();
  });
});
