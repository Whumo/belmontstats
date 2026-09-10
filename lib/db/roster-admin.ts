import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { athlete, contributionRecord, rosterEntry, team } from "@/schema";
import { EmptyNameError, InvalidGradeError, RecordNotFoundError } from "@/lib/errors";
import { safeRevalidatePath } from "@/lib/cache/revalidate";
import { formatSportLabel } from "@/lib/game/labels";
import type { SportName } from "@/config/school.config";

export interface AdminRosterEntry {
  athleteId: string;
  firstName: string;
  lastName: string;
  grade: number | null;
  jerseyNumber: number | null;
}

/** Admin roster screen's per-team list (T021) — includes jerseyNumber, unlike the public roster projection. */
export async function getTeamRosterForAdmin(
  teamId: string,
): Promise<AdminRosterEntry[]> {
  return db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      grade: athlete.grade,
      jerseyNumber: rosterEntry.jerseyNumber,
    })
    .from(rosterEntry)
    .innerJoin(athlete, eq(rosterEntry.athleteId, athlete.id))
    .where(eq(rosterEntry.teamId, teamId))
    .orderBy(athlete.lastName, athlete.firstName);
}

function validateGrade(grade: number): void {
  if (!Number.isInteger(grade) || grade < 9 || grade > 12) {
    throw new InvalidGradeError();
  }
}

function validateName(firstName: string, lastName: string): void {
  if (firstName.trim().length === 0 || lastName.trim().length === 0) {
    throw new EmptyNameError();
  }
}

export interface CreateRosterEntryInput {
  teamId: string;
  firstName: string;
  lastName: string;
  grade: number;
  /** Present → link this existing Athlete instead of creating a new one (contracts/roster-admin.md). */
  reuseAthleteId: string | null;
  /** Optional, per-team (requested mid-implementation alongside the jerseyNumber column). */
  jerseyNumber?: number | null;
  ipAddress: string;
}

export interface CreateRosterEntryResult {
  athleteId: string;
  /** Composite, not a surrogate key — roster_entry's real PK is (athleteId, teamId). */
  rosterEntryId: string;
}

/**
 * One-at-a-time roster entry create (T019, FR-007, FR-021). No search/
 * reuse UI exists yet (that's US7's T029) — this already accepts
 * `reuseAthleteId` per the contract, just unreachable from the UI until
 * then.
 */
export async function createRosterEntry(
  input: CreateRosterEntryInput,
): Promise<CreateRosterEntryResult> {
  if (!input.reuseAthleteId) {
    validateName(input.firstName, input.lastName);
    validateGrade(input.grade);
  }

  const result = await db.transaction(async (tx) => {
    let athleteId = input.reuseAthleteId;
    if (!athleteId) {
      const [row] = await tx
        .insert(athlete)
        .values({
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          grade: input.grade,
        })
        .returning({ id: athlete.id });
      athleteId = row!.id;
    }

    await tx.insert(rosterEntry).values({
      athleteId,
      teamId: input.teamId,
      jerseyNumber: input.jerseyNumber ?? null,
    });

    await tx.insert(contributionRecord).values({
      gameId: null,
      contributorName: "admin",
      action: "create",
      resource: `${input.teamId}:${athleteId}`,
      ipAddress: input.ipAddress,
    });

    return { athleteId, rosterEntryId: `${input.teamId}:${athleteId}` };
  });
  safeRevalidatePath(`/team/${input.teamId}`);
  return result;
}

export interface EditRosterEntryInput {
  teamId: string;
  athleteId: string;
  firstName?: string;
  lastName?: string;
  grade?: number;
  jerseyNumber?: number | null;
  ipAddress: string;
}

/**
 * Edits a roster line (T019). Name/grade live on the shared `Athlete`
 * row (apply to every team that athlete is on); `jerseyNumber` lives on
 * `RosterEntry` itself (per-team — the same athlete can wear a different
 * number on a different team, requested mid-implementation alongside the
 * schema column).
 */
export async function editRosterEntry(input: EditRosterEntryInput): Promise<void> {
  if (input.grade !== undefined) {
    validateGrade(input.grade);
  }
  if (input.firstName !== undefined || input.lastName !== undefined) {
    validateName(input.firstName ?? "x", input.lastName ?? "x");
  }

  await db.transaction(async (tx) => {
    const existing = await tx
      .select({ athleteId: rosterEntry.athleteId })
      .from(rosterEntry)
      .where(
        and(
          eq(rosterEntry.teamId, input.teamId),
          eq(rosterEntry.athleteId, input.athleteId),
        ),
      )
      .limit(1);
    if (!existing[0]) {
      throw new RecordNotFoundError("Roster entry");
    }

    const athleteUpdates: Record<string, unknown> = {};
    if (input.firstName !== undefined) athleteUpdates.firstName = input.firstName.trim();
    if (input.lastName !== undefined) athleteUpdates.lastName = input.lastName.trim();
    if (input.grade !== undefined) athleteUpdates.grade = input.grade;
    if (Object.keys(athleteUpdates).length > 0) {
      await tx.update(athlete).set(athleteUpdates).where(eq(athlete.id, input.athleteId));
    }

    if (input.jerseyNumber !== undefined) {
      await tx
        .update(rosterEntry)
        .set({ jerseyNumber: input.jerseyNumber })
        .where(
          and(
            eq(rosterEntry.teamId, input.teamId),
            eq(rosterEntry.athleteId, input.athleteId),
          ),
        );
    }

    await tx.insert(contributionRecord).values({
      gameId: null,
      contributorName: "admin",
      action: "edit",
      resource: `${input.teamId}:${input.athleteId}`,
      ipAddress: input.ipAddress,
    });
  });
  safeRevalidatePath(`/team/${input.teamId}`);
}

export interface SearchAthleteMatch {
  athleteId: string;
  firstName: string;
  lastName: string;
  grade: number | null;
}

/**
 * T027 (US7, FR-022, Section 2A): exact, case-insensitive, whitespace-
 * trimmed match on `(firstName + " " + lastName, grade)`. 2+ matches are
 * treated identically to zero matches (contracts/roster-admin.md) — the
 * caller never receives a disambiguation list.
 */
export async function searchAthlete(
  name: string,
  grade: number,
): Promise<SearchAthleteMatch | null> {
  const normalizedName = name.trim().toLowerCase().replace(/\s+/g, " ");
  const matches = await db
    .select({
      athleteId: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      grade: athlete.grade,
    })
    .from(athlete)
    .where(
      and(
        sql`lower(trim(${athlete.firstName}) || ' ' || trim(${athlete.lastName})) = ${normalizedName}`,
        eq(athlete.grade, grade),
      ),
    );
  return matches.length === 1 ? matches[0]! : null;
}

export interface BulkImportLine {
  line: string;
  status: "added" | "failed";
  athleteId?: string;
  reason?: string;
}

/**
 * T030 (US7, FR-021 AMENDED): one `name,grade` line per athlete (an
 * optional third field, jersey number, requested mid-implementation
 * alongside the roster_entry.jerseyNumber column — `Name,Grade,Number`),
 * no header row. Each line is validated and committed independently —
 * NOT one all-or-nothing transaction (plan.md's ARCH-005/006
 * Constitution Check) — a malformed line never blocks a valid one
 * elsewhere in the same paste. No search/reuse step: every valid line
 * always creates a new Athlete (FR-021, FR-022's carve-out).
 */
export async function bulkImportRoster(
  teamId: string,
  paste: string,
  ipAddress: string,
): Promise<BulkImportLine[]> {
  const lines = paste
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const results: BulkImportLine[] = [];
  for (const line of lines) {
    try {
      const parts = line.split(",").map((p) => p.trim());
      if (parts.length < 2 || parts.length > 3) {
        throw new Error('Expected "Name,Grade" or "Name,Grade,Number"');
      }
      const [namePart, gradePart, jerseyPart] = parts as [string, string, string?];
      const spaceIndex = namePart.lastIndexOf(" ");
      if (spaceIndex === -1) {
        throw new Error("Name must include first and last name");
      }
      const firstName = namePart.slice(0, spaceIndex).trim();
      const lastName = namePart.slice(spaceIndex + 1).trim();
      const grade = Number(gradePart);
      let jerseyNumber: number | null = null;
      if (jerseyPart !== undefined && jerseyPart.length > 0) {
        jerseyNumber = Number(jerseyPart);
        if (!Number.isInteger(jerseyNumber)) {
          throw new Error("Jersey number must be a whole number");
        }
      }

      validateName(firstName, lastName);
      validateGrade(grade);

      const { athleteId } = await createRosterEntry({
        teamId,
        firstName,
        lastName,
        grade,
        reuseAthleteId: null,
        jerseyNumber,
        ipAddress,
      });
      results.push({ line, status: "added", athleteId });
    } catch (error) {
      const reason =
        error instanceof EmptyNameError || error instanceof InvalidGradeError
          ? error.userMessage
          : error instanceof Error
            ? error.message
            : "Invalid line";
      results.push({ line, status: "failed", reason });
    }
  }
  return results;
}

export interface RosterDashboardTeam {
  teamId: string;
  label: string;
  count: number;
}

export interface RosterDashboard {
  needsRoster: RosterDashboardTeam[];
  started: RosterDashboardTeam[];
}

/** T036 (US7, FR-023): groups every Team by zero vs. ≥1 RosterEntry. */
export async function getRosterDashboard(): Promise<RosterDashboard> {
  const rows = await db
    .select({
      teamId: team.id,
      sport: team.sport,
      gender: team.gender,
      count: sql<number>`count(${rosterEntry.athleteId})::int`,
    })
    .from(team)
    .leftJoin(rosterEntry, eq(rosterEntry.teamId, team.id))
    .groupBy(team.id, team.sport, team.gender)
    .orderBy(team.sport, team.gender);

  const needsRoster: RosterDashboardTeam[] = [];
  const started: RosterDashboardTeam[] = [];
  for (const row of rows) {
    const entry = {
      teamId: row.teamId,
      label: formatSportLabel(row.sport as SportName, row.gender),
      count: row.count,
    };
    if (row.count === 0) {
      needsRoster.push(entry);
    } else {
      started.push(entry);
    }
  }
  return { needsRoster, started };
}

export interface RemoveRosterEntryInput {
  teamId: string;
  athleteId: string;
  ipAddress: string;
}

/** Removes a roster entry (T019). Only unlinks the athlete from this team — the Athlete row itself is never deleted (other teams may reference it). */
export async function removeRosterEntry(
  input: RemoveRosterEntryInput,
): Promise<void> {
  await db.transaction(async (tx) => {
    const deleted = await tx
      .delete(rosterEntry)
      .where(
        and(
          eq(rosterEntry.teamId, input.teamId),
          eq(rosterEntry.athleteId, input.athleteId),
        ),
      )
      .returning({ athleteId: rosterEntry.athleteId });
    if (deleted.length === 0) {
      throw new RecordNotFoundError("Roster entry");
    }

    await tx.insert(contributionRecord).values({
      gameId: null,
      contributorName: "admin",
      action: "remove",
      resource: `${input.teamId}:${input.athleteId}`,
      ipAddress: input.ipAddress,
    });
  });
  safeRevalidatePath(`/team/${input.teamId}`);
}
