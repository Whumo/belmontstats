import type { ExternalStatResult, ExternalStatSource } from "./types";

/**
 * KNOWN GAP — flagged rather than guessed, same pattern as
 * `maxpreps-source.ts`: SwimCloud's real markup structure hasn't been
 * inspected against Belmont's actual team page (Phase 8, T071/T073
 * resolve the real URL first). `stat-sync.ts` — the attach/upsert/sync-
 * vs-edit-precedence logic this source feeds — is fully implemented and
 * tested against a fake `ExternalStatSource`. Wiring this adapter to
 * real SwimCloud markup is the one remaining step (closed by US9's
 * T085, which also reuses this same adapter for the historical
 * backfill — contracts/stat-sync.md).
 */
export const swimCloudSource: ExternalStatSource = {
  async fetchResults({ teamSourceUrl }) {
    const response = await fetch(teamSourceUrl);
    if (!response.ok) {
      throw new Error(
        `SwimCloud request failed: ${response.status} ${response.statusText}`,
      );
    }
    return parseSwimCloudResults();
  },
};

function parseSwimCloudResults(): ExternalStatResult[] {
  throw new Error(
    "SwimCloud HTML parsing is not yet implemented — see the KNOWN GAP note in lib/scraper/swimcloud-source.ts",
  );
}
