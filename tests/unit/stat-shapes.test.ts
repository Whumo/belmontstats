import { describe, expect, it } from "vitest";
import { buildStatRows } from "@/lib/db/stat-shapes";
import { StatValidationError } from "@/lib/errors";

const GAME_ID = "game-1";
const ATHLETE_ID = "athlete-1";

describe("buildStatRows", () => {
  it("invasion: defaults missing fields to 0 and rejects unknown fields", () => {
    const { rows } = buildStatRows("invasion", GAME_ID, [
      { athleteId: ATHLETE_ID, statFields: { goals: 2, assists: 1 } },
    ]);
    expect(rows).toEqual([
      {
        gameId: GAME_ID,
        athleteId: ATHLETE_ID,
        goals: 2,
        assists: 1,
        shots: 0,
        saves: 0,
      },
    ]);

    expect(() =>
      buildStatRows("invasion", GAME_ID, [
        { athleteId: ATHLETE_ID, statFields: { touchdowns: 1 } },
      ]),
    ).toThrow(StatValidationError);
  });

  it("invasion: rejects negative and non-integer values", () => {
    expect(() =>
      buildStatRows("invasion", GAME_ID, [
        { athleteId: ATHLETE_ID, statFields: { goals: -1 } },
      ]),
    ).toThrow(StatValidationError);
    expect(() =>
      buildStatRows("invasion", GAME_ID, [
        { athleteId: ATHLETE_ID, statFields: { goals: 1.5 } },
      ]),
    ).toThrow(StatValidationError);
  });

  it("golf: allows a negative parRelative but rejects negative strokes", () => {
    const { rows } = buildStatRows("golf", GAME_ID, [
      { athleteId: ATHLETE_ID, statFields: { strokes: 72, parRelative: -3 } },
    ]);
    expect(rows[0]).toMatchObject({ strokes: 72, parRelative: -3 });

    expect(() =>
      buildStatRows("golf", GAME_ID, [
        { athleteId: ATHLETE_ID, statFields: { strokes: -1, parRelative: 0 } },
      ]),
    ).toThrow(StatValidationError);
  });

  it("tennis: validates the matchResult enum", () => {
    const { rows } = buildStatRows("tennis", GAME_ID, [
      {
        athleteId: ATHLETE_ID,
        statFields: { setsWon: 2, setsLost: 1, matchResult: "win" },
      },
    ]);
    expect(rows[0]).toMatchObject({ matchResult: "win" });

    expect(() =>
      buildStatRows("tennis", GAME_ID, [
        { athleteId: ATHLETE_ID, statFields: { matchResult: "forfeit" } },
      ]),
    ).toThrow(StatValidationError);
  });

  it("wrestling: method is optional", () => {
    const { rows } = buildStatRows("wrestling", GAME_ID, [
      {
        athleteId: ATHLETE_ID,
        statFields: { weightClass: 145, result: "win" },
      },
    ]);
    expect(rows[0]?.method).toBeUndefined();
  });

  it("trackAndField: builds one row per event and requires a non-empty events array", () => {
    const { rows } = buildStatRows("trackAndField", GAME_ID, [
      {
        athleteId: ATHLETE_ID,
        statFields: {
          events: [
            {
              eventName: "100m",
              resultType: "time",
              resultValue: 12.4,
              place: 3,
            },
            {
              eventName: "Long Jump",
              resultType: "distance",
              resultValue: 5.8,
            },
          ],
        },
      },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      eventName: "100m",
      resultValue: 12.4,
      place: 3,
    });
    expect(rows[1]?.place).toBeUndefined();

    expect(() =>
      buildStatRows("trackAndField", GAME_ID, [
        { athleteId: ATHLETE_ID, statFields: { events: [] } },
      ]),
    ).toThrow(StatValidationError);
  });

  it("crossCountry: requires a positive time", () => {
    expect(() =>
      buildStatRows("crossCountry", GAME_ID, [
        { athleteId: ATHLETE_ID, statFields: { timeSeconds: 0 } },
      ]),
    ).toThrow(StatValidationError);
  });
});
