import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { season, team } from "@/schema";
import {
  createRosterEntry,
  editRosterEntry,
  getTeamRosterForAdmin,
  removeRosterEntry,
} from "@/lib/db/roster-admin";
import { getTeamSchedule } from "@/lib/db/public-reads";
import { resetDb } from "../helpers/db";

async function seedTeam(): Promise<string> {
  const [seasonRow] = await db
    .insert(season)
    .values({
      label: "Fall 2026",
      startDate: "2026-09-01",
      endDate: "2026-11-15",
      seasonType: "fall",
    })
    .returning();
  const [teamRow] = await db
    .insert(team)
    .values({ sport: "soccer", gender: "girls", seasonId: seasonRow!.id })
    .returning();
  return teamRow!.id;
}

/** T018 (US2): adding an athlete via the admin screen makes them appear on the team's public roster page. */
describe("roster-admin -> public roster page", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("makes a newly-created athlete appear on getTeamSchedule's roster", async () => {
    const teamId = await seedTeam();

    const { athleteId } = await createRosterEntry({
      teamId,
      firstName: "Sarah",
      lastName: "Chen",
      grade: 11,
      reuseAthleteId: null,
      ipAddress: "127.0.0.1",
    });

    const data = await getTeamSchedule(teamId);
    expect(data?.roster).toEqual([
      { id: athleteId, firstName: "Sarah", lastName: "Chen" },
    ]);
  });

  it("removes an athlete from the public roster after removeRosterEntry", async () => {
    const teamId = await seedTeam();
    const { athleteId } = await createRosterEntry({
      teamId,
      firstName: "Jordan",
      lastName: "Lee",
      grade: 10,
      reuseAthleteId: null,
      ipAddress: "127.0.0.1",
    });

    await removeRosterEntry({ teamId, athleteId, ipAddress: "127.0.0.1" });

    const data = await getTeamSchedule(teamId);
    expect(data?.roster).toEqual([]);
  });

  it("edit updates the athlete's grade seen on future reads", async () => {
    const teamId = await seedTeam();
    const { athleteId } = await createRosterEntry({
      teamId,
      firstName: "Jamie",
      lastName: "Fox",
      grade: 9,
      reuseAthleteId: null,
      ipAddress: "127.0.0.1",
    });

    await editRosterEntry({
      teamId,
      athleteId,
      grade: 10,
      jerseyNumber: 7,
      ipAddress: "127.0.0.1",
    });

    const roster = await getTeamRosterForAdmin(teamId);
    expect(roster[0]?.grade).toBe(10);
    expect(roster[0]?.jerseyNumber).toBe(7);
  });
});
