# Contract: Three New Public Pages

All three are read-only public pages (no auth, matches the existing `app/(public)/` pattern), rendered via ISR like the rest of the public site.

## Athlete Career Profile — `app/(public)/athlete/[athleteId]/career/page.tsx` (NEW)

**Data source**: `getAthleteSeasonRollup(athleteId)` (`lib/rollup/index.ts`, existing, unmodified — already joins `rosterEntry` → `team` with no season filter, so it's already multi-season/multi-sport by construction, per the CEO-review grounding verified against source).

**Layout contract**: header card (name, avatar, `Class of {classYear}` if `class-year-alumni-model` has migrated this athlete, else current grade as fallback — reads `computeGrade()`'s result, gracefully degrading if `classYear` is null); one card per sport played, season-by-season stat lines using the existing mono/maroon number treatment (`box-score-table.tsx`'s established style); time-type results via `formatDuration()`.

**Edge case** (spec): an athlete with only one season still reads as complete — no "coming soon" framing, single-card layout.

## Multi-Year Program History — `app/(public)/team/[teamId]/history/page.tsx` (NEW)

**Data source**: `getTeamSeasonHistory(sport, gender)` (see `cross-season-query.md`) — resolved from the given `teamId`'s own `sport`/`gender` (one lookup to get those, then the cross-season query).

**Layout contract**: list of seasons (most recent first), each row showing that season's record, linking into the team page's season-scoped view (`?season=` param). Sparse-state message (FR-015) when 0-2 seasons exist: "Building history — check back as more seasons are recorded" (positive framing, not a broken-looking near-empty table).

## Public Alumni Page — `app/(public)/alumni/page.tsx` (NEW)

**Data source**: `getAlumniBySport()` (`lib/db/alumni.ts`, built by `class-year-alumni-model` — this feature is a pure consumer, see that sub-feature's `contracts/alumni-query.md`).

**Layout contract**: grouped list, sport as the top-level heading, athlete name + years played as each row within a sport group. Sparse-state message (FR-015) when very few/no alumni exist yet, same positive framing as Program History.

**Dependency**: this page cannot render meaningfully until `class-year-alumni-model` has shipped and at least some athletes have a `classYear` past their graduation date — if built/deployed before that, the page renders the sparse-state message for every sport (not an error, just an accurate reflection of "no alumni data yet").
