/**
 * Per-deployment configuration (FR-023). Forking this project for a new
 * school requires editing only this file — no changes to core app logic.
 */

export type Gender = "boys" | "girls";

/** Gender-neutral sport name — Team pairs this with a Gender (FR-017). */
export type SportName =
  | "soccer"
  | "field_hockey"
  | "lacrosse"
  | "ice_hockey"
  | "volleyball"
  | "baseball"
  | "softball"
  | "cross_country"
  | "track_and_field"
  | "swimming"
  | "golf"
  | "tennis"
  | "wrestling";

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
  | "trackAndField"
  | "swimming"
  | "golf"
  | "tennis"
  | "wrestling";

export const statShapeBySport: Record<SportName, StatShape> = {
  soccer: "invasion",
  field_hockey: "invasion",
  lacrosse: "invasion",
  ice_hockey: "invasion",
  volleyball: "volleyball",
  baseball: "diamond",
  softball: "diamond",
  cross_country: "crossCountry",
  track_and_field: "trackAndField",
  swimming: "swimming",
  golf: "golf",
  tennis: "tennis",
  wrestling: "wrestling",
};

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
}

export const schoolConfig = {
  name: "Belmont",
  fullName: "Belmont High School",
  mascot: "Marauders",
  colors: {
    primary: "#0A1F44", // Belmont navy — structural/brand color (docs/design.md)
    secondary: "#6B0F1A", // Belmont maroon — accent/action color (docs/design.md)
  },
  /**
   * Static action-photo paths for the home page hero slideshow
   * (docs/design.md "Photo mechanism") — public/ paths, e.g.
   * "/team-photos/1.jpg". Empty until real photos are added; no code
   * change needed to populate later, just add files + paths here.
   */
  heroImages: [] as string[],
  sports: [
    { sport: "soccer", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "field_hockey", genders: ["girls"], maxPrepsTeamUrl: null },
    { sport: "lacrosse", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "ice_hockey", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "volleyball", genders: ["girls"], maxPrepsTeamUrl: null },
    { sport: "baseball", genders: ["boys"], maxPrepsTeamUrl: null },
    { sport: "softball", genders: ["girls"], maxPrepsTeamUrl: null },
    {
      sport: "cross_country",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
    },
    {
      sport: "track_and_field",
      genders: ["boys", "girls"],
      maxPrepsTeamUrl: null,
    },
    { sport: "swimming", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "golf", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "tennis", genders: ["boys", "girls"], maxPrepsTeamUrl: null },
    { sport: "wrestling", genders: ["boys"], maxPrepsTeamUrl: null },
  ] satisfies SportOffering[],
};
