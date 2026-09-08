import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { submitBoxScore } from "@/lib/db/box-score";
import { assertNotRateLimited, searchRule } from "@/lib/auth/rate-limit";
import { resetDb } from "../helpers/db";
import { seedAthlete, seedGame } from "../helpers/seed";

vi.mock("@/lib/ai-search/gemini", () => ({ askGemini: vi.fn() }));

import { askGemini } from "@/lib/ai-search/gemini";
import { POST } from "@/app/api/search/route";

/** T051 — exercises the route handler directly, mocking only the Gemini call (contracts/ai-search.md). */
function postSearch(question: string, ip = "1.2.3.4"): Promise<Response> {
  const request = new NextRequest("http://localhost/api/search", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: JSON.stringify({ question }),
  });
  return POST(request);
}

describe("POST /api/search", () => {
  beforeEach(async () => {
    await resetDb();
    vi.mocked(askGemini).mockReset();
  });

  it("rejects a malformed body with 400", async () => {
    const response = await postSearch("");
    expect(response.status).toBe(400);
  });

  it("returns a grounded answer with a real source link", async () => {
    const { gameId, teamId } = await seedGame({
      sport: "soccer",
      gender: "girls",
      gameStatus: "awaiting_stats",
    });
    const athleteId = await seedAthlete(teamId, {
      firstName: "Jane",
      lastName: "Doe",
    });
    await submitBoxScore({
      gameId,
      contributorName: "Coach",
      stats: [
        { athleteId, statFields: { goals: 3, assists: 1, shots: 5, saves: 0 } },
      ],
      ipAddress: "127.0.0.1",
    });

    vi.mocked(askGemini).mockResolvedValue(
      JSON.stringify({
        answer:
          "Jane Doe has scored 3 goals across 1 recorded game this season.",
        sourceUrl: `/athlete/${athleteId}`,
      }),
    );

    const response = await postSearch("How many goals did Jane Doe score?");
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.answer).toContain("3 goals");
    expect(body.sourceUrl).toBe(`/athlete/${athleteId}`);
  });

  it("says so explicitly for an out-of-scope question rather than inventing a number", async () => {
    vi.mocked(askGemini).mockResolvedValue(
      JSON.stringify({
        answer: "I don't have any recorded data for that.",
        sourceUrl: null,
      }),
    );

    const response = await postSearch(
      "How many touchdowns did the football team score?",
    );
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.sourceUrl).toBeNull();
    expect(body.answer).toContain("don't have");
  });

  it("discards a hallucinated sourceUrl that doesn't match any real record", async () => {
    vi.mocked(askGemini).mockResolvedValue(
      JSON.stringify({
        answer: "Some answer.",
        sourceUrl: "/athlete/not-a-real-record",
      }),
    );
    const response = await postSearch("anything");
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.sourceUrl).toBeNull();
  });

  it("returns 502 AISearchUnavailableError when the model output isn't valid JSON", async () => {
    vi.mocked(askGemini).mockResolvedValue("not json at all");
    const response = await postSearch("anything");
    const body = await response.json();
    expect(response.status).toBe(502);
    expect(body.error).toBe("AISearchUnavailableError");
  });

  it("returns 429 once the per-visitor rate limit is exceeded", async () => {
    const ip = "5.5.5.5";
    for (let i = 0; i < searchRule.limit; i++) {
      await assertNotRateLimited("search", ip, searchRule);
    }
    vi.mocked(askGemini).mockResolvedValue(
      JSON.stringify({ answer: "x", sourceUrl: null }),
    );

    const response = await postSearch("anything", ip);
    const body = await response.json();
    expect(response.status).toBe(429);
    expect(body.error).toBe("RateLimitedError");
  });
});
