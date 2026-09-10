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
  | "rugby";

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
 * Field hockey never gets a box score — no PIN-protected entry link, no
 * stat-entry form, ever (FR-006, FR-018). A past-date `scheduled` game
 * for this sport computes to `final_score_only`, not `awaiting_stats`
 * (that label is reserved for sports where a live crew submission is
 * genuinely still pending — FR-018). Distinct from `AUTO_SYNCED_SPORTS`:
 * those sports still get stats, just via automated sync instead of a
 * crew; field hockey never gets per-athlete stats at all.
 */
export const NO_STAT_ENTRY_SPORTS: ReadonlySet<SportName> = new Set([
  "field_hockey",
]);

/**
 * Belmont's v1 sport offering: every varsity sport except football and
 * basketball (spec.md Assumptions), explicitly including track and
 * cross-country. `genders` lists which gendered teams actually exist for
 * that sport at Belmont.
 */
interface SportOffering {
  sport: SportName;
  genders: Gender[];
  /**
   * The MaxPreps team schedule page URL to scrape for this sport/gender
   * (lib/scraper). Left blank until the founder supplies Belmont's real
   * team URLs — see the KNOWN GAP note in lib/scraper/maxpreps-source.ts.
   */
  maxPrepsTeamUrl: string | null;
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

export const schoolConfig = {
  name: "Belmont",
  fullName: "Belmont High School",
  mascot: "Marauders",
  colors: {
    primary: "#0A1F44", // Belmont navy — structural/brand color (docs/v1/v1-design.md)
    secondary: "#6B0F1A", // Belmont maroon — accent/action color (docs/v1/v1-design.md)
  },
  /**
   * Static action-photo paths for the home page hero slideshow
   * (docs/v1/v1-design.md "Photo mechanism") — public/ paths, e.g.
   * "/team-photos/1.jpg". Empty until real photos are added; no code
   * change needed to populate later, just add files + paths here.
   */
  heroImages: [] as string[],
  sports: [
    { sport: "soccer", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "field_hockey", genders: ["girls"], maxPrepsTeamUrl: null },
    { sport: "lacrosse", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "ice_hockey", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    // Extended boys+girls (was girls-only) — the Boys Volleyball catch,
    // spec.md Assumptions, data-model.md Config changes.
    { sport: "volleyball", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "baseball", genders: ["boys"], maxPrepsTeamUrl: null },
    { sport: "softball", genders: ["girls"], maxPrepsTeamUrl: null },
    {
      sport: "cross_country",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
      mileSplitTeamUrl: null,
    },
    // Indoor/outdoor Track split (FR-002, FR-049) — two independent teams,
    // not one team competing in two seasons.
    {
      sport: "track",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
      mileSplitTeamUrl: null,
    },
    {
      sport: "outdoor_track",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
      mileSplitTeamUrl: null,
    },
    {
      sport: "swimming",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
      swimCloudTeamUrl: null,
    },
    { sport: "tennis", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "rugby", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
  ] satisfies SportOffering[],
};
