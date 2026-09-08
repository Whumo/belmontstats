import { beforeEach, describe, expect, it } from "vitest";
import { buildSearchContext } from "@/lib/ai-search/context";
import { submitBoxScore } from "@/lib/db/box-score";
import { resetDb } from "../helpers/db";
import { seedAthlete, seedGame } from "../helpers/seed";

/** T052 — the AI search context must never carry pin_hash, admin session data, or ContributionRecord fields (FR-021). */
describe("buildSearchContext data boundary", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("excludes pin hashes and contributor identity/IP while still surfacing the recorded stats", async () => {
    const { gameId, teamId, pin } = await seedGame({
      sport: "soccer",
      gender: "girls",
      gameStatus: "awaiting_stats",
    });
    const athleteId = await seedAthlete(teamId, {
      firstName: "Jane",
      lastName: "Doe",
    });
    const contributorName = "Very Unique Contributor Name";
    const ipAddress = "203.0.113.77";
    await submitBoxScore({
      gameId,
      contributorName,
      stats: [
        { athleteId, statFields: { goals: 2, assists: 1, shots: 4, saves: 0 } },
      ],
      ipAddress,
    });

    const context = await buildSearchContext();
    const serialized = JSON.stringify(context);

    expect(serialized).not.toContain(pin);
    expect(serialized).not.toContain(contributorName);
    expect(serialized).not.toContain(ipAddress);
    expect(serialized.toLowerCase()).not.toContain("pinhash");
    expect(serialized.toLowerCase()).not.toContain("pin_hash");
    expect(serialized.toLowerCase()).not.toContain("adminsession");
    expect(serialized.toLowerCase()).not.toContain("admin_session");

    // Sanity check: this isn't a false pass from an empty/broken context.
    expect(serialized).toContain("Jane");
    expect(serialized).toContain("goals=2");
  });
});
