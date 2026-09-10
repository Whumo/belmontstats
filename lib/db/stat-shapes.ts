import type { StatShape } from "@/config/school.config";
import { gameStatInvasion } from "@/schema/stats/invasion";
import { gameStatVolleyball } from "@/schema/stats/volleyball";
import { gameStatDiamond } from "@/schema/stats/diamond";
import { gameStatCrossCountry } from "@/schema/stats/cross-country";
import { gameStatTrackField } from "@/schema/stats/track-field";
import { gameStatSwimming } from "@/schema/stats/swimming";
import { gameStatTennis } from "@/schema/stats/tennis";
import { gameStatRugby } from "@/schema/stats/rugby";
import { gameStatDiving } from "@/schema/stats/diving";
import { StatValidationError } from "@/lib/errors";
import {
  asStatRecord,
  validateEnum,
  validateNonEmptyString,
  validateNonNegativeInt,
  validateNumericFields,
  validateOptionalPositiveInt,
  validatePositiveNumber,
} from "./stat-validation";

export interface StatSubmissionInput {
  athleteId: string;
  statFields: unknown;
}

/** The concrete stat tables — all share a `gameId` column, unlike the generic `PgTable` type. */
export type StatTable =
  | typeof gameStatInvasion
  | typeof gameStatVolleyball
  | typeof gameStatDiamond
  | typeof gameStatCrossCountry
  | typeof gameStatTrackField
  | typeof gameStatSwimming
  | typeof gameStatTennis
  | typeof gameStatRugby
  | typeof gameStatDiving;

export interface BuiltStatRows {
  table: StatTable;
  rows: Record<string, unknown>[];
}

/** One shape (invasion, volleyball, diamond, rugby): a flat non-negative-int field set. */
function buildFlatNumericRows(
  table: StatTable,
  fields: readonly string[],
  gameId: string,
  submissions: StatSubmissionInput[],
): BuiltStatRows {
  const rows = submissions.map((s) => ({
    gameId,
    athleteId: s.athleteId,
    ...validateNumericFields(s.statFields, fields),
  }));
  return { table, rows };
}

function buildCrossCountryRows(
  gameId: string,
  submissions: StatSubmissionInput[],
): BuiltStatRows {
  const rows = submissions.map((s) => {
    const obj = asStatRecord(s.statFields);
    return {
      gameId,
      athleteId: s.athleteId,
      timeSeconds: validatePositiveNumber(obj, "timeSeconds"),
      place: validateOptionalPositiveInt(obj, "place"),
    };
  });
  return { table: gameStatCrossCountry, rows };
}

function buildTennisRows(
  gameId: string,
  submissions: StatSubmissionInput[],
): BuiltStatRows {
  const rows = submissions.map((s) => {
    const obj = asStatRecord(s.statFields);
    return {
      gameId,
      athleteId: s.athleteId,
      setsWon: validateNonNegativeInt(obj, "setsWon", { optional: true }),
      setsLost: validateNonNegativeInt(obj, "setsLost", { optional: true }),
      matchResult: validateEnum(obj, "matchResult", ["win", "loss"] as const),
    };
  });
  return { table: gameStatTennis, rows };
}

/** Validates the `events` array shared by trackAndField, swimming, and diving statFields. */
function validateEventsArray(statFields: unknown): Record<string, unknown>[] {
  const obj = asStatRecord(statFields);
  const events = obj.events;
  if (!Array.isArray(events) || events.length === 0) {
    throw new StatValidationError(
      "events",
      '"events" must be a non-empty array',
    );
  }
  return events.map((event) => asStatRecord(event));
}

function buildTrackFieldRows(
  gameId: string,
  submissions: StatSubmissionInput[],
): BuiltStatRows {
  const rows = submissions.flatMap((s) =>
    validateEventsArray(s.statFields).map((event) => ({
      gameId,
      athleteId: s.athleteId,
      eventName: validateNonEmptyString(event, "eventName"),
      resultType: validateEnum(event, "resultType", [
        "time",
        "distance",
      ] as const),
      resultValue: validatePositiveNumber(event, "resultValue"),
      place: validateOptionalPositiveInt(event, "place"),
    })),
  );
  return { table: gameStatTrackField, rows };
}

function buildSwimmingRows(
  gameId: string,
  submissions: StatSubmissionInput[],
): BuiltStatRows {
  const rows = submissions.flatMap((s) =>
    validateEventsArray(s.statFields).map((event) => ({
      gameId,
      athleteId: s.athleteId,
      eventName: validateNonEmptyString(event, "eventName"),
      timeSeconds: validatePositiveNumber(event, "timeSeconds"),
      place: validateOptionalPositiveInt(event, "place"),
    })),
  );
  return { table: gameStatSwimming, rows };
}

/** Mirrors buildSwimmingRows, substituting a judged score for a time (FR-032, research.md #3). */
function buildDivingRows(
  gameId: string,
  submissions: StatSubmissionInput[],
): BuiltStatRows {
  const rows = submissions.flatMap((s) =>
    validateEventsArray(s.statFields).map((event) => ({
      gameId,
      athleteId: s.athleteId,
      eventName: validateNonEmptyString(event, "eventName"),
      judgedScore: validatePositiveNumber(event, "judgedScore"),
      place: validateOptionalPositiveInt(event, "place"),
    })),
  );
  return { table: gameStatDiving, rows };
}

const INVASION_FIELDS = ["goals", "assists", "shots", "saves"] as const;
const VOLLEYBALL_FIELDS = [
  "kills",
  "assists",
  "digs",
  "aces",
  "blocks",
] as const;
const DIAMOND_FIELDS = [
  "atBats",
  "hits",
  "runs",
  "rbis",
  "walks",
  "strikeouts",
] as const;
const RUGBY_FIELDS = ["tries", "conversions", "penaltyGoals"] as const;

/** Validates every submitted athlete's statFields for `shape` and builds the rows to write. */
export function buildStatRows(
  shape: StatShape,
  gameId: string,
  submissions: StatSubmissionInput[],
): BuiltStatRows {
  switch (shape) {
    case "invasion":
      return buildFlatNumericRows(
        gameStatInvasion,
        INVASION_FIELDS,
        gameId,
        submissions,
      );
    case "volleyball":
      return buildFlatNumericRows(
        gameStatVolleyball,
        VOLLEYBALL_FIELDS,
        gameId,
        submissions,
      );
    case "diamond":
      return buildFlatNumericRows(
        gameStatDiamond,
        DIAMOND_FIELDS,
        gameId,
        submissions,
      );
    case "rugby":
      return buildFlatNumericRows(
        gameStatRugby,
        RUGBY_FIELDS,
        gameId,
        submissions,
      );
    case "crossCountry":
      return buildCrossCountryRows(gameId, submissions);
    case "tennis":
      return buildTennisRows(gameId, submissions);
    case "trackAndField":
      return buildTrackFieldRows(gameId, submissions);
    case "swimming":
      return buildSwimmingRows(gameId, submissions);
    case "diving":
      return buildDivingRows(gameId, submissions);
  }
}
