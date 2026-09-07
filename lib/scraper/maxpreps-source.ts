import type { ExternalGame, ExternalScheduleSource } from "./types";

/**
 * KNOWN GAP — flagged rather than guessed: MaxPreps team schedule pages are
 * a client-rendered app; a plain HTTP fetch does not reliably expose game
 * data without inspecting the real page's markup/embedded data for
 * Belmont's actual team URLs, which weren't available to verify while
 * building this module. Implementing a parser against guessed markup would
 * be worse than leaving this explicit: it would look correct, then fail
 * silently or misparse on Belmont's real pages the day this ships.
 *
 * `syncSchedule` (sync.ts) — the upsert/PIN-generation/failure-alert logic
 * this source feeds — is fully implemented and tested against a fake
 * `ExternalScheduleSource`. Wiring this adapter to the real MaxPreps
 * markup is the one remaining step, to be done against Belmont's actual
 * team page URLs (see `config/school.config.ts` `maxPrepsTeamUrl`).
 */
export const maxPrepsSource: ExternalScheduleSource = {
  async fetchSchedule({ teamSourceUrl }) {
    const response = await fetch(teamSourceUrl);
    if (!response.ok) {
      throw new Error(
        `MaxPreps request failed: ${response.status} ${response.statusText}`,
      );
    }
    return parseMaxPrepsSchedule(await response.text());
  },
};

function parseMaxPrepsSchedule(_html: string): ExternalGame[] {
  throw new Error(
    "MaxPreps HTML parsing is not yet implemented — see the KNOWN GAP note in lib/scraper/maxpreps-source.ts",
  );
}
