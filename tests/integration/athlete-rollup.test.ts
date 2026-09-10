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
      sport: "track",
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
    const track = rollup!.teams.find((t) => t.sport === "track");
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

  // T040 (US3, FR-004): rugby's flat-numeric shape sums across games via
  // the same selectRugbyRows/sumFlatRows path every other flat shape uses.
  it("rugby: sums tries/conversions/penaltyGoals across two games", async () => {
    const g1 = await seedGame({
      sport: "rugby",
      gender: "boys",
      gameStatus: "awaiting_stats",
    });
    const athleteId = await seedAthlete(g1.teamId, {
      firstName: "Sam",
      lastName: "Ruck",
    });
    const g2 = await seedGame({
      sport: "rugby",
      gender: "boys",
      teamId: g1.teamId,
      gameStatus: "awaiting_stats",
      opponent: "Second Opponent",
    });

    await submitBoxScore({
      gameId: g1.gameId,
      contributorName: "Coach",
      stats: [
        { athleteId, statFields: { tries: 2, conversions: 1, penaltyGoals: 0 } },
      ],
      ipAddress: "127.0.0.1",
    });
    await submitBoxScore({
      gameId: g2.gameId,
      contributorName: "Coach",
      stats: [
        { athleteId, statFields: { tries: 1, conversions: 0, penaltyGoals: 2 } },
      ],
      ipAddress: "127.0.0.1",
    });

    const rollup = await getAthleteSeasonRollup(athleteId);
    expect(rollup!.teams[0]!.summary).toEqual({
      kind: "totals",
      totals: { tries: 3, conversions: 1, penaltyGoals: 2 },
    });
  });

  // T016 (US1, FR-002, Acceptance Scenario 2): indoor Track and Outdoor
  // Track are independent SportName values / Team rows — no special-case
  // code exists to combine them, so this just confirms that structural
  // fact holds for a real multi-sport athlete.
  it("treats indoor Track and Outdoor Track as two independent team memberships, never combined", async () => {
    const indoorGame = await seedGame({
      sport: "track",
      gender: "girls",
      gameStatus: "awaiting_stats",
      seasonType: "winter",
    });
    const athleteId = await seedAthlete(indoorGame.teamId, {
      firstName: "Riley",
      lastName: "Sprinter",
    });
    const outdoorGame = await seedGame({
      sport: "outdoor_track",
      gender: "girls",
      gameStatus: "awaiting_stats",
      seasonType: "spring",
    });
    await addToRoster(athleteId, outdoorGame.teamId);

    await submitBoxScore({
      gameId: indoorGame.gameId,
      contributorName: "Coach",
      stats: [
        {
          athleteId,
          statFields: {
            events: [
              { eventName: "55m", resultType: "time", resultValue: 7.2 },
            ],
          },
        },
      ],
      ipAddress: "127.0.0.1",
    });
    await submitBoxScore({
      gameId: outdoorGame.gameId,
      contributorName: "Coach",
      stats: [
        {
          athleteId,
          statFields: {
            events: [
              { eventName: "100m", resultType: "time", resultValue: 12.9 },
            ],
          },
        },
      ],
      ipAddress: "127.0.0.1",
    });

    const rollup = await getAthleteSeasonRollup(athleteId);
    expect(rollup).not.toBeNull();
    expect(rollup!.teams).toHaveLength(2);
    expect(rollup!.teams.map((t) => t.teamId).sort()).toEqual(
      [indoorGame.teamId, outdoorGame.teamId].sort(),
    );

    const indoor = rollup!.teams.find((t) => t.sport === "track");
    const outdoor = rollup!.teams.find((t) => t.sport === "outdoor_track");
    expect(indoor?.summary.kind).toBe("log");
    expect(outdoor?.summary.kind).toBe("log");
    if (indoor?.summary.kind === "log" && outdoor?.summary.kind === "log") {
      expect(indoor.summary.entries).toHaveLength(1);
      expect(outdoor.summary.entries).toHaveLength(1);
      expect(indoor.summary.entries[0]?.eventName).toBe("55m");
      expect(outdoor.summary.entries[0]?.eventName).toBe("100m");
    }
  });

  it("returns null for an athlete that doesn't exist", async () => {
    const rollup = await getAthleteSeasonRollup(
      "00000000-0000-0000-0000-000000000000",
    );
    expect(rollup).toBeNull();
  });
});
