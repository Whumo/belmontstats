import { describe, expect, it } from "vitest";
import { renderShareCard } from "@/lib/share-card";
import { RenderError } from "@/lib/errors";
import type { BoxScoreMeta, BoxScoreStats } from "@/lib/db/box-score-read";

const meta: BoxScoreMeta = {
  gameId: "g1",
  opponent: "Rival High",
  date: "2026-09-20",
  homeAway: "home",
  sport: "soccer",
  gender: "girls",
  shape: "invasion",
  status: "stats_submitted",
  teamScore: null,
  opponentScore: null,
};

describe("renderShareCard", () => {
  it("renders a PNG image when there are recorded stats", async () => {
    const stats: BoxScoreStats = {
      kind: "flat",
      rows: [
        {
          athleteId: "a1",
          firstName: "Jane",
          lastName: "Doe",
          goals: 2,
          assists: 1,
          shots: 5,
          saves: 0,
        },
      ],
    };

    const response = renderShareCard(meta, stats);
    expect(response).toBeInstanceOf(Response);
    expect(response.headers.get("content-type")).toBe("image/png");
    const buf = await response.arrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(0);
  });

  it("throws RenderError when there are no recorded stats to show", () => {
    const stats: BoxScoreStats = { kind: "flat", rows: [] };
    expect(() => renderShareCard(meta, stats)).toThrow(RenderError);
  });
});
