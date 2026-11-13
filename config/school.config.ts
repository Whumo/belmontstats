/**
 * Per-deployment configuration (FR-023). Forking this project for a new
 * school requires editing only this file — no changes to core app logic.
 */

export type Gender = "boys" | "girls";

/**
 * Gender-neutral sport name — Team pairs this with a Gender (FR-017).
 * `"wrestling"`/`"golf"` retired (FR-039); `"track_and_field"` retired and
 * replaced by the independent `"track"` (indoor)/`"outdoor_track"` split,
 * not a rename (FR-049); `"rugby"` added (FR-004) —
 * 002-full-season-data-rollout.
 */
export type SportName =
  | "soccer"
  | "field_hockey"
  | "lacrosse"
  | "ice_hockey"
  | "volleyball"
  | "baseball"
  | "softball"
  | "cross_country"
  | "track"
  | "outdoor_track"
  | "swimming"
  | "tennis"
  | "rugby"
  | "basketball";

/**
 * Which per-sport stat table shape (schema/stats/*.ts) a sport writes to.
 * Sports sharing an identical stat shape share a table (DES-016 DRY) rather
 * than each getting a near-duplicate table — see schema/design-notes.md.
 */
export type StatShape =
  | "invasion" // goals/assists/shots/saves: soccer, field hockey, lacrosse, ice hockey
  | "volleyball"
  | "diamond" // at-bats/hits/runs/RBI: baseball, softball
  | "crossCountry"
  | "trackAndField" // shared by track (indoor) and outdoor_track — same data shape, split sport identity (FR-011)
  | "swimming"
  | "tennis"
  | "rugby" // NEW (FR-004): tries/conversions/penalty goals
  | "diving"; // NEW (FR-032): judged score, not consolidated with swimming (DES-016 exception)

export const statShapeBySport: Record<SportName, StatShape> = {
  soccer: "invasion",
  field_hockey: "invasion",
  lacrosse: "invasion",
  ice_hockey: "invasion",
  volleyball: "volleyball",
  baseball: "diamond",
  softball: "diamond",
  cross_country: "crossCountry",
  track: "trackAndField",
  outdoor_track: "trackAndField",
  swimming: "swimming",
  tennis: "tennis",
  rugby: "rugby",
  basketball: "invasion",
};

/**
 * The 4 sports whose games sync automatically from SwimCloud/MileSplit
 * instead of crew PIN entry (FR-027/028/031) — swim & dive syncs both
 * shapes for one Team, so "swimming" here means "the swim & dive team,"
 * not just the swimming shape. Drives `getEffectiveGameStatus`'s
 * `no_data_available` vs. `awaiting_stats` branch (lib/game/effective-
 * status.ts) and FR-047's entry-page eligibility gate.
 */
export const AUTO_SYNCED_SPORTS: ReadonlySet<SportName> = new Set([
  "swimming",
  "cross_country",
  "track",
  "outdoor_track",
]);

/**
 * Sports that never get a box score (e.g. final_score_only). In V3, field hockey
 * has been enabled as an enterable invasion sport alongside soccer, lacrosse, and
 * ice hockey per V3 Roadmap Item 2.3.
 */
export const NO_STAT_ENTRY_SPORTS: ReadonlySet<SportName> = new Set();

/**
 * Belmont's v1 sport offering: every varsity sport except football and
 * basketball (spec.md Assumptions), explicitly including track and
 * cross-country. `genders` lists which gendered teams actually exist for
 * that sport at Belmont.
 */
interface SportOffering {
  sport: SportName;
  genders: Gender[];
  name?: string;
  gender?: Gender;
  season?: "fall" | "winter" | "spring";
  /**
   * The MaxPreps team schedule page URL to scrape for this sport/gender
   * (lib/scraper). Used directly for single-gender sports and as the
   * fallback for any gender not overridden in `maxPrepsTeamUrlByGender`.
   * Left blank until the founder supplies Belmont's real team URLs — see
   * the KNOWN GAP note in lib/scraper/maxpreps-source.ts.
   */
  maxPrepsTeamUrl: string | null;
  /**
   * NEW (Phase 8 T071 finding): MaxPreps gives 6 of these sports distinct
   * boys/girls team pages (soccer, lacrosse, ice hockey, volleyball,
   * tennis, rugby) rather than one shared page — a single
   * `maxPrepsTeamUrl` can't represent that. A gender present here
   * overrides `maxPrepsTeamUrl`; use `resolveMaxPrepsUrl` to read the
   * effective URL for a given gender rather than reading either field
   * directly.
   */
  maxPrepsTeamUrlByGender?: Partial<Record<Gender, string | null>>;
  /**
   * NEW (002-full-season-data-rollout, FR-017/SC-003, Phase 8 T072/T073):
   * only meaningful for cross_country/track/outdoor_track
   * (mileSplitTeamUrl) and swimming (swimCloudTeamUrl) respectively —
   * `null` everywhere else. Left blank until Phase 8 resolves Belmont's
   * real team/meet-page URLs, same deferred-URL-resolution pattern as
   * `maxPrepsTeamUrl`.
   */
  mileSplitTeamUrl?: string | null;
  swimCloudTeamUrl?: string | null;
}

/**
 * The effective MaxPreps URL for a sport/gender, honoring
 * `maxPrepsTeamUrlByGender`'s per-gender override when present. `null`
 * means "MaxPreps never creates Games for this team" — the ongoing sync
 * pipeline (lib/scraper/sync.ts, lib/scraper/run-sync.ts) treats that as
 * the signal to let the MileSplit/SwimCloud stat sync create the Game
 * instead (Phase 8 finding: Belmont's cross country and boys swim & dive
 * have no MaxPreps team page at all).
 */
export function resolveMaxPrepsUrl(
  offering: Pick<SportOffering, "maxPrepsTeamUrl" | "maxPrepsTeamUrlByGender">,
  gender: Gender,
): string | null {
  const override = offering.maxPrepsTeamUrlByGender?.[gender];
  return override !== undefined ? override : offering.maxPrepsTeamUrl;
}

export const schoolConfig = {
  name: "Belmont",
  fullName: "Belmont High School",
  mascot: "Marauders",
  /**
   * NEW (003-v3-roadmap/design-overhaul, research.md #2): two-letter
   * state code, used by formatOpponentName() to suppress a redundant
   * in-state suffix on MaxPreps-sourced opponent names (e.g. "Weston
   * (MA)" -> "Weston"). Keeping this in config, not hardcoded in the
   * formatter, matches this file's own stated portability goal.
   */
  homeState: "MA",
  colors: {
    primary: "#0A1F44", // Belmont navy — structural/brand color (docs/v1/v1-design.md)
    secondary: "#6B0F1A", // Belmont maroon — accent/action color (docs/v1/v1-design.md)
  },
  heroImages: [
    "/images/hero/hero-1.jpg",
    "/images/hero/hero-2.jpg",
    "/images/hero/hero-3.jpg",
    "/images/hero/hero-4.jpg",
    "/images/hero/hero-5.jpg",
    "/images/teams/boys_track_header.jpg",
  ],
  sports: [
    // Phase 8 (T071): MaxPreps gives soccer separate boys/girls pages —
    // the base URL resolves to the boys team.
    {
      sport: "soccer",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/soccer/",
      maxPrepsTeamUrlByGender: {
        girls:
          "https://www.maxpreps.com/ma/belmont/belmont-marauders/soccer/girls/",
      },
    },
    {
      sport: "field_hockey",
      genders: ["girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/field-hockey/",
    },
    // Base URL resolves to the boys team, same pattern as soccer.
    {
      sport: "lacrosse",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/lacrosse/",
      maxPrepsTeamUrlByGender: {
        girls:
          "https://www.maxpreps.com/ma/belmont/belmont-marauders/lacrosse/girls/",
      },
    },
    // Base URL resolves to the boys team, same pattern as soccer/lacrosse.
    {
      sport: "ice_hockey",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/ice-hockey/",
      maxPrepsTeamUrlByGender: {
        girls:
          "https://www.maxpreps.com/ma/belmont/belmont-marauders/ice-hockey/girls/",
      },
    },
    // Extended boys+girls (was girls-only) — the Boys Volleyball catch,
    // spec.md Assumptions, data-model.md Config changes. Unlike
    // soccer/lacrosse/ice hockey, MaxPreps's base URL here resolves to
    // the GIRLS team (volleyball predates the boys team on MaxPreps).
    {
      sport: "volleyball",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/volleyball/",
      maxPrepsTeamUrlByGender: {
        boys: "https://www.maxpreps.com/ma/belmont/belmont-marauders/volleyball/boys/",
      },
    },
    {
      sport: "baseball",
      genders: ["boys"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/baseball/",
    },
    {
      sport: "softball",
      genders: ["girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/softball/",
    },
    // No MaxPreps page exists for cross country at all (Phase 8 finding,
    // confirmed 404 under every URL pattern tried) — `maxPrepsTeamUrl`
    // stays null for both genders, which signals the ongoing sync
    // (run-sync.ts) to let MileSplit create the Game instead of MaxPreps
    // (founder decision 2026-09-10).
    {
      sport: "cross_country",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
      mileSplitTeamUrl:
        "https://ma.milesplit.com/teams/19194-belmont-high-school",
    },
    // Indoor/outdoor Track split (FR-002, FR-049) — two independent teams,
    // not one team competing in two seasons. MaxPreps does NOT split
    // indoor/outdoor — one boys page and one girls page cover the whole
    // year, so `track` and `outdoor_track` share identical MaxPreps URLs
    // below. MileSplit likewise has no further subdivision (founder
    // couldn't find one) — same one team page for both.
    {
      sport: "track",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/track-field/",
      maxPrepsTeamUrlByGender: {
        girls:
          "https://www.maxpreps.com/ma/belmont/belmont-marauders/track-field/girls/",
      },
      mileSplitTeamUrl:
        "https://ma.milesplit.com/teams/19194-belmont-high-school",
    },
    {
      sport: "outdoor_track",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/track-field/",
      maxPrepsTeamUrlByGender: {
        girls:
          "https://www.maxpreps.com/ma/belmont/belmont-marauders/track-field/girls/",
      },
      mileSplitTeamUrl:
        "https://ma.milesplit.com/teams/19194-belmont-high-school",
    },
    // Girls swim & dive has a real (if currently empty) MaxPreps page;
    // boys swim & dive has none (404 under every pattern tried) — same
    // MaxPreps-owns-it-when-present, MileSplit/SwimCloud-creates-the-Game-
    // otherwise rule as cross country (founder decision 2026-09-10).
    {
      sport: "swimming",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
      maxPrepsTeamUrlByGender: {
        girls:
          "https://www.maxpreps.com/ma/belmont/belmont-marauders/swimming/girls/fall/",
      },
      swimCloudTeamUrl: "https://www.swimcloud.com/team/3398/",
    },
    // Girls tennis: confirmed the team exists but has no MaxPreps page
    // (founder decision 2026-09-10) — stays in config for manual entry,
    // maxPrepsTeamUrl resolves to null for that gender only.
    {
      sport: "tennis",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/tennis/",
      maxPrepsTeamUrlByGender: { girls: null },
    },
    // Rugby has a MaxPreps page for both genders but it's an empty,
    // never-populated template (0-0, no schedule, no roster) — founder
    // decision 2026-09-10 was to leave this null rather than wire in a
    // page with nothing real on it. Rugby is fully manual-entry (US3)
    // regardless.
    { sport: "rugby", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    // Basketball (Winter) — boys and girls varsity basketball.
    {
      name: "Boys Basketball",
      sport: "basketball",
      gender: "boys",
      season: "winter",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/basketball/",
    },
    {
      name: "Girls Basketball",
      sport: "basketball",
      gender: "girls",
      season: "winter",
      genders: ["girls"],
      maxPrepsTeamUrl:
        "https://www.maxpreps.com/ma/belmont/belmont-marauders/basketball/girls/",
      maxPrepsTeamUrlByGender: {
        girls:
          "https://www.maxpreps.com/ma/belmont/belmont-marauders/basketball/girls/",
      },
    },
  ] satisfies SportOffering[],
};
