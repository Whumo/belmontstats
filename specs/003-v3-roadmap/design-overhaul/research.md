# Phase 0 Research: Public Site Design Overhaul

## 1. Cross-season query shape

**Decision**: New `getTeamSeasonHistory(sport: SportName, gender: Gender): Promise<TeamSeasonSummary[]>` in `lib/db/public-reads.ts`, returning one entry per season with that season's record and a link into the existing team page's season-scoped view.

**Rationale**: Verified against `schema/team.ts` — `team` has a `unique().on(sport, gender, seasonId)` constraint, meaning a new season literally creates new `Team` rows; there is no existing query that groups a program's `Team` rows across seasons (confirmed: `getTeamSchedule()` takes one `teamId` and returns one team's data only). The season dropdown (User Story 1) needs the list of available seasons for a given sport/gender to populate its options; the Program History page (User Story 4) needs the same grouping plus each season's record. One function serves both consumers.

**Alternatives considered**: A materialized "program" concept as a new table — rejected as unnecessary; `(sport, gender)` is already a stable enough grouping key without a new table, since `Team.sport` is free text matched against the `SportName` union and `Team.gender` is a fixed enum.

## 2. Opponent-name in-state suffix suppression

**Decision**: A new `homeState` field on `schoolConfig` (`config/school.config.ts`) — currently absent (confirmed by inspection; only `name`/`fullName`/`mascot`/`colors`/`heroImages`/`sports` exist today). `formatOpponentName(rawName: string): string` strips a trailing `" (XX)"` two-letter state suffix when `XX === schoolConfig.homeState`, keeps it otherwise.

**Rationale**: MaxPreps-sourced opponent names carry a state suffix (e.g., "Weston (MA)") — redundant for a Massachusetts school's own visitors, per the source design review's finding. The home state needs to live in config (not hardcoded "MA" in the formatter) since this project is explicitly built to be forked for other schools (`school.config.ts`'s own doc comment: "Forking this project for a new school requires editing only this file").

**Alternatives considered**: Hardcoding "MA" in the formatter — rejected, breaks the project's own stated portability goal.

## 3. Jersey-number query gap

**Decision**: Add `jerseyNumber: rosterEntry.jerseyNumber` to `getTeamSchedule()`'s roster `select` in `lib/db/public-reads.ts`.

**Rationale**: Verified by direct inspection — `getTeamSchedule()`'s roster query currently selects only `id`, `firstName`, `lastName` from a `rosterEntry` join, never `jerseyNumber` (which exists on the schema, added in 002, and is already used by the admin roster screen's `AdminRosterEntry`). The team-page wireframe shows jersey numbers; without this one-line addition, the redesigned page cannot render them. Small, isolated fix — no schema change, this data already exists.

## 4. `formatDuration()` format

**Decision**: `formatDuration(seconds: number): string`, producing `mm:ss.cc` for typical values, extending to `h:mm:ss` only if seconds exceed 3600 (not expected in practice for XC/track events per the spec's own note that cross country 5K times can exceed 20 minutes but not an hour).

**Rationale**: Verified against `schema/stats/cross-country.ts` and `app/entry/[gameId]/event-fields.tsx` — `resultValue` is stored as a plain numeric field (raw seconds) with no formatter anywhere in the codebase today (confirmed by grep — displayed as a raw decimal in `season-summary.tsx` and `box-score-table.tsx`). This is a pure, easily-unit-tested function with no dependency on any external library.

**Alternatives considered**: A date/time library (e.g., `date-fns`) for formatting — rejected as unnecessary; the format is simple enough for a ~10-line pure function, and adding a dependency for it would violate DES-001 YAGNI / Constitution PROC-015 (new dependencies need approval, none justified here).

## 5. Touch-target and color-contrast audit method

**Decision**: A manual grep-and-review sweep across `app/` and `components/` for every clickable/pill-styled element (not an automated tool run) — each found element gets an explicit decision recorded in `tasks.md`: real shaded treatment + ≥44×44px, or an intentionally low-emphasis style with a stated reason.

**Rationale**: This kind of visual audit isn't reliably automatable at this codebase's size without introducing new tooling (e.g., an axe-core CI check) that wasn't requested and isn't justified by a single feature (DES-001). A grep for common clickable patterns (`<button`, `role="button"`, pill-styled `<span>`/`<Link>` with `rounded-full`) followed by manual visual/DOM inspection is sufficient and matches how the already-completed `StatusPill` 3-tier work was done.

**Alternatives considered**: Adding `@axe-core/playwright` for automated contrast/target-size checks — a reasonable future investment, but a new dev dependency not currently justified by this one pass; noted as a possible follow-up, not adopted here.
