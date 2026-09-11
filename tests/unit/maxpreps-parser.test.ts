import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { parseMaxPrepsSchedule } from "@/lib/scraper/maxpreps-source";

/**
 * Fixture captured from Belmont's real MaxPreps boys soccer 2025-26
 * schedule page (`__NEXT_DATA__` JSON only, page chrome stripped) —
 * Phase 9, 2026-09-10. This is the ground truth this parser is built
 * against; if MaxPreps changes its description-sentence wording, this
 * test is the canary.
 */
describe("parseMaxPrepsSchedule (real fixture)", () => {
  const html = readFileSync(
    "tests/fixtures/maxpreps-soccer-25-26.html",
    "utf-8",
  );
  const games = parseMaxPrepsSchedule(
    html,
    "https://www.maxpreps.com/ma/belmont/belmont-marauders/soccer/25-26/schedule/",
  );

  it("parses every contest that has a result sentence, skipping the rest", () => {
    // 23 total contests on the real page; 3 carry no description sentence
    // at all (verified against the raw JSON, not a parser bug).
    expect(games).toHaveLength(20);
  });

  it("parses a tie where Belmont is the sentence's subject", () => {
    const g = games.find((g) => g.date === "2025-08-22");
    expect(g).toMatchObject({
      opponent: "Boston Latin Academy (Dorchester, MA)",
      homeAway: "away",
      teamScore: 0,
      opponentScore: 0,
    });
  });

  it("inverts home/away and swaps score order when the OPPONENT is the sentence's subject", () => {
    // "On 8/28, the Weston varsity soccer team tied their away ... match
    // against Belmont (MA) by a score of 0-0." — Weston (subject) away
    // means Belmont was home.
    const g = games.find((g) => g.date === "2025-08-28");
    expect(g).toMatchObject({
      opponent: "Weston",
      homeAway: "home",
      teamScore: 0,
      opponentScore: 0,
    });
  });

  it("puts the winner's score first regardless of which side is the subject", () => {
    // "On 9/2, the Belmont varsity soccer team won their away conference
    // match against Melrose (MA) by a score of 3-0."
    const g = games.find((g) => g.date === "2025-09-02");
    expect(g).toMatchObject({
      opponent: "Melrose (MA)",
      homeAway: "away",
      teamScore: 3,
      opponentScore: 0,
    });
  });

  it("infers the correct calendar year from the season-suffixed URL for a fall-season date", () => {
    for (const g of games) {
      expect(g.date.startsWith("2025-")).toBe(true);
    }
  });

  it("derives a stable externalSourceId from MaxPreps's own contest guid", () => {
    const g = games.find((g) => g.date === "2025-08-22");
    expect(g?.externalSourceId).toBe(
      "maxpreps-f47065d6-b57e-40e4-9d11-bb1dfc19c00a",
    );
  });
});

describe("parseMaxPrepsSchedule (current/future season, no score yet)", () => {
  const html = readFileSync(
    "tests/fixtures/maxpreps-soccer-current.html",
    "utf-8",
  );
  // No season suffix on this URL (matches the ongoing sync's real
  // teamSourceUrl shape) — year must be inferred from today's date
  // instead of a URL segment.
  const games = parseMaxPrepsSchedule(
    html,
    "https://www.maxpreps.com/ma/belmont/belmont-marauders/soccer/schedule/",
  );

  it("parses a not-yet-played game with no score, inverting home/away when Belmont isn't the subject", () => {
    // "The Newton North varsity soccer team has an away non-conference
    // match @ Belmont (MA) on Saturday, September 19 @ 7p." — Newton
    // North (subject) away means Belmont is home.
    const g = games.find((g) => g.date === "2026-09-19");
    expect(g).toMatchObject({ opponent: "Newton North", homeAway: "home" });
    expect(g?.teamScore).toBeUndefined();
    expect(g?.opponentScore).toBeUndefined();
  });

  it("parses a not-yet-played game where Belmont is the subject", () => {
    // "The Belmont varsity soccer team has an away conference match @
    // Burlington (MA) on Tuesday, September 29 @ 4:15p."
    const g = games.find((g) => g.date === "2026-09-29");
    expect(g).toMatchObject({
      opponent: "Burlington (MA)",
      homeAway: "away",
    });
  });
});
