import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { gamePendingResult, team } from "@/schema";
import { createRosterEntry } from "@/lib/db/roster-admin";
import { attachAthleteResult } from "@/lib/scraper/stat-sync";
import { InvalidGradeError, RecordNotFoundError } from "@/lib/errors";
import type { Gender, SportName } from "@/config/school.config";

/**
 * Admin review queue for historical-backfill results with no roster
 * match (`schema/pending-result.ts`'s own doc comment has the full
 * founder-decision context, 2026-09-14). One group per (team, athlete
 * name) — an athlete typically appears across several meets/events, and
 * this is resolved once per name, not once per result.
 */
export interface PendingAthleteGroup {
  teamId: string;
  sport: SportName;
  gender: Gender;
  athleteName: string;
  resultCount: number;
  eventNames: string[];
}

export async function listPendingAthletes(): Promise<PendingAthleteGroup[]> {
  const rows = await db
    .select({
      teamId: gamePendingResult.teamId,
      athleteName: gamePendingResult.athleteName,
      eventName: gamePendingResult.eventName,
      sport: team.sport,
      gender: team.gender,
    })
    .from(gamePendingResult)
    .innerJoin(team, eq(gamePendingResult.teamId, team.id));

  const groups = new Map<string, PendingAthleteGroup>();
  for (const row of rows) {
    const key = `${row.teamId}::${row.athleteName}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        teamId: row.teamId,
        sport: row.sport as SportName,
        gender: row.gender,
        athleteName: row.athleteName,
        resultCount: 0,
        eventNames: [],
      };
      groups.set(key, group);
    }
    group.resultCount++;
    if (!group.eventNames.includes(row.eventName)) {
      group.eventNames.push(row.eventName);
    }
  }
  return [...groups.values()].sort((a, b) =>
    a.athleteName.localeCompare(b.athleteName),
  );
}

export interface ResolvePendingInput {
  teamId: string;
  athleteName: string;
  action: "create" | "ignore";
  /** Required for "create" — same 9-12 validation as one-at-a-time roster entry (contracts/roster-admin.md). */
  grade?: number;
  ipAddress: string;
}

/**
 * "ignore" deletes the pending rows with no other effect. "create" turns
 * the name into a real Athlete + RosterEntry (reusing the same
 * `createRosterEntry` path the manual admin roster screen uses, so it
 * gets the same ContributionRecord audit trail) and attaches every
 * pending result for that (team, name) pair via `attachAthleteResult`
 * (the same per-sport stat-table write the ongoing sync uses) before
 * deleting the now-resolved pending rows.
 */
export async function resolvePendingAthlete(
  input: ResolvePendingInput,
): Promise<{ athleteId: string | null }> {
  const pending = await db
    .select()
    .from(gamePendingResult)
    .where(
      and(
        eq(gamePendingResult.teamId, input.teamId),
        eq(gamePendingResult.athleteName, input.athleteName),
      ),
    );
  if (pending.length === 0) {
    throw new RecordNotFoundError("Pending result");
  }

  if (input.action === "ignore") {
    await db
      .delete(gamePendingResult)
      .where(
        and(
          eq(gamePendingResult.teamId, input.teamId),
          eq(gamePendingResult.athleteName, input.athleteName),
        ),
      );
    return { athleteId: null };
  }

  if (input.grade === undefined) {
    throw new InvalidGradeError();
  }

  const [teamRow] = await db
    .select({ sport: team.sport })
    .from(team)
    .where(eq(team.id, input.teamId))
    .limit(1);
  if (!teamRow) {
    throw new RecordNotFoundError("Team");
  }
  const sport = teamRow.sport as SportName;

  const [firstName, ...rest] = input.athleteName.trim().split(/\s+/);
  const lastName = rest.join(" ");

  const { athleteId } = await createRosterEntry({
    teamId: input.teamId,
    firstName: firstName ?? "",
    lastName,
    grade: input.grade,
    reuseAthleteId: null,
    ipAddress: input.ipAddress,
  });

  for (const row of pending) {
    await attachAthleteResult({
      sport,
      gameId: row.gameId,
      athleteId,
      athleteResult: {
        athleteName: input.athleteName,
        eventName: row.eventName,
        resultValue: row.resultValue,
        resultType: (row.resultType as "time" | "distance" | null) ?? undefined,
        place: row.place ?? undefined,
      },
      allowOverwrite: true, // freshly resolved — no human edit exists yet to protect
    });
  }

  await db
    .delete(gamePendingResult)
    .where(
      and(
        eq(gamePendingResult.teamId, input.teamId),
        eq(gamePendingResult.athleteName, input.athleteName),
      ),
    );

  return { athleteId };
}
