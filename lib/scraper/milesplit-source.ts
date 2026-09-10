import type { ExternalStatResult, ExternalStatSource } from "./types";

/**
 * KNOWN GAP — flagged rather than guessed, same pattern as
 * `maxpreps-source.ts`/`swimcloud-source.ts`: MileSplit's real markup
 * structure hasn't been inspected against Belmont's actual team/meet
 * pages (Phase 8, T072 resolves the real URL first). Per-meet
 * enumeration (dozens of fetches per team, CEO review cross-model
 * tension 3) is the real parser's job (T081, US6) — this stub only
 * needs to satisfy the interface shape for `stat-sync.ts`'s already-
 * tested attach logic. `research.md` #4's FR-048 request-pacing delay
 * applies to the real per-meet enumeration loop, not this stub.
 */
export const mileSplitSource: ExternalStatSource = {
  async fetchResults({ teamSourceUrl }) {
    const response = await fetch(teamSourceUrl);
    if (!response.ok) {
      throw new Error(
        `MileSplit request failed: ${response.status} ${response.statusText}`,
      );
    }
    return parseMileSplitResults();
  },
};

function parseMileSplitResults(): ExternalStatResult[] {
  throw new Error(
    "MileSplit HTML parsing is not yet implemented — see the KNOWN GAP note in lib/scraper/milesplit-source.ts",
  );
}
