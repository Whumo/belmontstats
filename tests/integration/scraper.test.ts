import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { game, season, team } from "@/schema";
import { syncTeamSchedule } from "@/lib/scraper/sync";
import type { ExternalScheduleSource } from "@/lib/scraper/types";
import { resetDb } from "../helpers/db";

/**
 * T028 — requires a real Postgres DATABASE_URL (TEST-014 fresh DB per
 * test). Uses a fake ExternalScheduleSource rather than the real
 * MaxPreps adapter (see lib/scraper/maxpreps-source.ts KNOWN GAP note) —
 * this test verifies the sync/upsert/alert logic this project owns, not
 * a third party's page markup.
 */
describe("syncTeamSchedule", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("creates a new game row with a hashed pin for a configured team", async () => {
    const [seasonRow] = await db
      .insert(season)
      .values({
        label: "Test Season",
        startDate: "2020-01-01",
        endDate: "2099-12-31",
        seasonType: "fall",
      })
      .returning();
    await db
      .insert(team)
      .values({ sport: "soccer", gender: "boys", seasonId: seasonRow!.id });

    const fakeSource: ExternalScheduleSource = {
      fetchSchedule: vi.fn().mockResolvedValue([
        {
          externalSourceId: "mp-123",
          opponent: "Rival High",
          date: "2026-09-20",
          homeAway: "home",
        },
      ]),
    };

    await syncTeamSchedule(
      fakeSource,
      "soccer",
      "boys",
      "https://example.com/soccer",
    );

    const rows = await db
      .select()
      .from(game)
      .where(eq(game.externalSourceId, "mp-123"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.opponent).toBe("Rival High");
    expect(rows[0]?.gameStatus).toBe("scheduled");
    expect(rows[0]?.pinHash).not.toBe("");
  });

  it("updates opponent/date on an existing game without touching its pin or status", async () => {
    const [seasonRow] = await db
      .insert(season)
      .values({
        label: "Test Season",
        startDate: "2020-01-01",
        endDate: "2099-12-31",
        seasonType: "fall",
      })
      .returning();
    const [teamRow] = await db
      .insert(team)
      .values({ sport: "soccer", gender: "boys", seasonId: seasonRow!.id })
      .returning();
    const [existingGame] = await db
      .insert(game)
      .values({
        teamId: teamRow!.id,
        opponent: "Old Opponent",
        date: "2026-09-20",
        homeAway: "home",
        externalSourceId: "mp-456",
        pinHash: "unchanged-hash",
        gameStatus: "stats_submitted",
      })
      .returning();

    const fakeSource: ExternalScheduleSource = {
      fetchSchedule: vi.fn().mockResolvedValue([
        {
          externalSourceId: "mp-456",
          opponent: "New Opponent",
          date: "2026-09-21",
          homeAway: "away",
        },
      ]),
    };

    await syncTeamSchedule(
      fakeSource,
      "soccer",
      "boys",
      "https://example.com/soccer",
    );

    const [updated] = await db
      .select()
      .from(game)
      .where(eq(game.id, existingGame!.id));
    expect(updated?.opponent).toBe("New Opponent");
    expect(updated?.homeAway).toBe("away");
    expect(updated?.pinHash).toBe("unchanged-hash");
    expect(updated?.gameStatus).toBe("stats_submitted");
  });

  it("alerts on fetch failure without throwing, and writes no game rows", async () => {
    const [seasonRow] = await db
      .insert(season)
      .values({
        label: "Test Season",
        startDate: "2020-01-01",
        endDate: "2099-12-31",
        seasonType: "fall",
      })
      .returning();
    await db
      .insert(team)
      .values({ sport: "soccer", gender: "boys", seasonId: seasonRow!.id });

    const failingSource: ExternalScheduleSource = {
      fetchSchedule: vi
        .fn()
        .mockRejectedValue(new Error("site layout changed")),
    };
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await expect(
      syncTeamSchedule(
        failingSource,
        "soccer",
        "boys",
        "https://example.com/soccer",
      ),
    ).resolves.toBeUndefined();

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining("scraper_failure"),
    );
    const rows = await db.select().from(game);
    expect(rows).toHaveLength(0);

    consoleErrorSpy.mockRestore();
  });

  it("does nothing when no team exists for the current season", async () => {
    const fakeSource: ExternalScheduleSource = { fetchSchedule: vi.fn() };

    await syncTeamSchedule(
      fakeSource,
      "soccer",
      "boys",
      "https://example.com/soccer",
    );

    expect(fakeSource.fetchSchedule).not.toHaveBeenCalled();
  });
});
