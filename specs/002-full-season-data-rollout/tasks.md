---
description: "Task list for Full-Season Data Rollout (v2)"
---

# Tasks: Full-Season Data Rollout (v2)

**Input**: Design documents from `specs/002-full-season-data-rollout/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md — all present.

**Tests**: Included and REQUIRED — constitution TEST-001–TEST-009 mandate unit
tests for business logic and integration tests for every route/endpoint,
same as 001's precedent (`specs/001-varsity-sports-hub/tasks.md`).

**Phase labeling**: Per constitution PROC-027, every phase is labeled
`[CODE]` (AI work) or `[HUMAN]` (human-only work) — never mixed within one
phase.

**Organization**: Tasks are grouped by user story (from spec.md) to enable
independent implementation and testing of each story. User Story 4 was
cut during `/plan-eng-review` (superseded by User Story 8 — see spec.md
Clarifications) and has no phase here. **Regenerated 2026-09-10** to fold
in `/speckit-clarify` round 2's User Story 9 (SwimCloud historical
backfill) and FR-049 (`track_and_field` retirement), and to close two
`/speckit-analyze` coverage gaps (FR-003, FR-033) — task numbers above
~T050 differ from the prior version of this file as a result.

## Format: `[ID] [P?] [Story?] [CODE|HUMAN] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US5,
  US6, US7, US8, US9); omitted for Setup/Foundational/Polish phases
- **[CODE]/[HUMAN]**: Required on every task per constitution PROC-027

---

## Phase 1: Setup [CODE]

**Purpose**: No new dependencies or credentials are needed for this
feature (plan.md Technical Context) — this phase is deliberately thin.

- [x] T001 [CODE] Confirm `.env`/`vercel.json` need no new variables — this
      feature reuses `DATABASE_URL`, `ADMIN_SECRET`, `CRON_SECRET` unchanged;
      document this explicitly in a one-line comment near the existing
      `vercel.json` crons array before T063 adds the two new cron entries

**Validation** (AI): `npm run typecheck` and `npm run lint` pass on the
unmodified codebase (baseline check before any feature code lands).

---

## Phase 2: Foundational — Schema, Config, Seeding [CODE]

**Purpose**: Core structural changes every user story depends on. Blocks
all user-story work. Order matters — see `data-model.md` Migrations +
Config changes and `docs/v2/v2-ceo-review.md` Step 0E Hour 1 for the
dependency reasoning (config must deploy before the seeding script runs,
since `SportName` is static TypeScript, not DB-driven).

**⚠️ CRITICAL**: No user story work can begin until this phase and Human
Review Gate 1 are complete.

- [x] T002 [CODE] Migration 1 (isolated, FR-025): add `game_status` enum
      values `final_score_only`, `no_data_available`, `stats_synced`; create
      `season_type` enum (`fall`/`winter`/`spring`); create `sync_source` enum
      (`swimcloud`/`milesplit`) in `schema/migrations/` — no application code
      references any new value yet (data-model.md Migrations #1)
- [x] T003 [CODE] Update `config/school.config.ts`: add `SportName` values
      `rugby`, `track`, `outdoor_track`; remove `wrestling`, `golf`, and the
      pre-split `track_and_field` (and their `statShapeBySport` entries —
      FR-049, added during the `/speckit-clarify`/`/speckit-plan` re-run);
      map `track`/`outdoor_track` to the existing `"trackAndField"`
      `StatShape` (FR-011 — the data shape is unchanged, only the sport
      identity splits); extend `volleyball`'s `genders` array to `["boys",
"girls"]` (data-model.md Config changes, spec.md Assumptions — the
      easy-to-miss Boys Volleyball catch) — depends on T002 for the enum
      types this config indirectly assumes exist downstream
- [x] T004 [CODE] Deploy T003's config change (this is a code deploy, not
      a DB migration) — **must land before T005's seeding script runs**
      (rollout-order Section 9A, `docs/v2/v2-ceo-review.md`)
- [x] T005 [CODE] Migration 2: add `season.season_type` column (nullable
      first, backfill existing rows from their known season, then `NOT NULL`
      — data-model.md Season); create `schema/stats/rugby.ts`
      (`game_stat_rugby`) and `schema/stats/diving.ts` (`game_stat_diving`)
      per data-model.md; create `schema/sync-status.ts` (`sync_status`) and
      seed its 2 rows (`swimcloud`, `milesplit`, both `last_success_at: null`)
- [x] T006 [CODE] One-time seed script (`scripts/seed-season-teams.ts`
      or `schema/seed/`): insert `Season`/`Team` rows for all ~22 confirmed
      fall/winter/spring sport/gender combinations (spec.md FR-001, FR-009,
      FR-010), including Rugby and the indoor/outdoor Track split, now that
      T004's config deploy makes these `SportName` values valid — depends on
      T004, T005
- [x] T007 [CODE] Migration 3 (FR-039, FR-049): hard-delete any existing
      wrestling/golf/`track_and_field` `RosterEntry` → `Game` → `Team` rows
      (FK order) — depends on T003 (config no longer references these
      sports) and T006 (new Season/Team structure is in place first, so this
      cleanup doesn't race the seed script). `track_and_field`'s rows are
      deleted, not migrated to `"track"`/`"outdoor_track"` — no real data
      exists to preserve (spec.md Assumptions, research.md #6)
- [x] T008 [P] [CODE] Regression test (IRON RULE, `docs/v2/
v2-eng-review.md`): every remaining `lib/db/stat-shapes.ts` case
      (invasion, volleyball, diamond, crossCountry, tennis, trackAndField,
      swimming — not yet rugby/diving, those land in US3/US8) still resolves
      correctly after wrestling/golf/`track_and_field` removal, in
      `tests/unit/stat-shapes.test.ts`
- [x] T009 [CODE] Run `npx drizzle-kit push` against the dev DB; verify
      T002/T005 migrations and T007's hard-delete all apply cleanly
- [x] T010 [P] [CODE] Add persistent admin nav bar shell to `app/admin/
(protected)/layout.tsx` (FR-040): desktop horizontal nav, mobile
      hamburger with focus-trap + Escape + `aria-expanded` (FR-045); start
      with just the "Games" link — "Rosters" and "Sync" links are added by
      US2/US7 (T022) and US8 (T065) respectively, once those routes exist

**Validation** (AI): `npm test` passes T008; `npx drizzle-kit push`
succeeds with zero errors; a query for `sport IN ('wrestling','golf',
'track_and_field')` across `team`/`game`/`roster_entry` returns zero
rows; a query for `season_type` on every existing `season` row returns a
non-null value.

---

## 🛑 Human Review Gate 1 — Foundational Schema & Config

**Why here**: this phase runs 3 hard-deletes and 3 schema migrations
against a real Postgres DB that may already hold live 001 data (real
games, real rosters) — the single most expensive-to-reverse phase in this
feature (constitution PROC-038).

**Verification checklist**:

- [x] `npx drizzle-kit push` (T009) applied with zero errors — note: hangs
      indefinitely against Supabase's transaction-mode pooler (port 6543);
      applied cleanly via the session-mode pooler (port 5432) instead
- [x] `tests/unit/stat-shapes.test.ts` (T008) passes — no regression from
      wrestling/golf/`track_and_field` removal (11/11; full suite 86/86)
- [x] Manually confirm zero wrestling/golf/`track_and_field` rows remain
      (`SELECT * FROM team WHERE sport IN ('wrestling','golf',
'track_and_field')` — must return 0 rows) — confirmed 0 rows
- [x] Manually confirm the seed script (T006) created the expected ~22
      Season/Team rows, spot-checking Rugby and both Track teams exist with
      the correct `season_type` — 23 teams created; Rugby (boys+girls,
      spring) and Track (winter)/Outdoor Track (spring) both confirmed
      correct, including swimming's girls→fall/boys→winter split (FR-001)
- [x] Confirm no application code anywhere references
      `final_score_only`/`no_data_available`/`stats_synced` yet (grep for
      each string outside `schema/` and test files) — Postgres enum-addition
      ordering constraint (FR-025) — **PARTIAL, approved deviation**:
      `lib/game/effective-status.ts`, `lib/game/labels.ts`, and the admin
      games page already reference these 3 values, forced by TypeScript's
      exhaustive-switch checking once the enum grew. The actual Postgres
      constraint (a new enum value can't be used in the same transaction
      that adds it) is not violated — the schema push fully committed before
      any of this code runs. Founder reviewed and approved past this
      deviation (2026-09-10).

**Commands to run**:

```bash
npx drizzle-kit push
npm test -- stat-shapes
```

**What blocks this gate**: any migration error, any surviving
wrestling/golf/`track_and_field` row, or any premature reference to a new
`game_status` value in application code.

**Required before human approval**: commit all work up to this point
(constitution PROC-040).

---

## Phase 3: User Story 1 — Every Sport Lands in the Right Season (Priority: P1) 🎯 MVP part 1 [CODE]

**Goal**: schedules, rosters, and season rollups group correctly by
season; excluded sports (football, basketball, wrestling, golf) appear
nowhere; field hockey shows the new "final score only" state.

**Independent Test**: quickstart.md Scenario 1.

### Tests for User Story 1

- [x] T011 [P] [US1] [CODE] Integration test: every seeded Team appears
      under the correct season heading on its public page, in
      `tests/integration/season-grouping.test.ts`
- [x] T012 [P] [US1] [CODE] Unit test: `getEffectiveGameStatus` correctly
      returns `final_score_only` for a field-hockey-shaped game with a score
      and no box score, in `tests/unit/effective-status.test.ts`

### Implementation for User Story 1

- [x] T013 [US1] [CODE] Extend `GameStatus` type and
      `getEffectiveGameStatus` in `lib/game/effective-status.ts` to recognize
      `final_score_only` (FR-018) — depends on T002
- [x] T014 [US1] [CODE] Add `final_score_only` to `STATUS_LABELS` in
      `lib/game/labels.ts` ("Final score")
- [x] T015 [US1] [CODE] Update field-hockey and any score-only game
      rendering on `app/(public)/team/[teamId]/page.tsx` and `app/(public)/
box-score/[gameId]/page.tsx` to show the final-score-only state instead
      of "Stats pending," with no PIN/entry affordance (FR-006, FR-018)
- [x] T016 [US1] [CODE] Verify athlete season rollup (`lib/rollup/
index.ts`) correctly treats indoor Track and Outdoor Track as two
      independent team memberships for a multi-sport athlete (FR-002) — no
      code change expected (already structural per 001), add the regression
      test confirming it

**Checkpoint**: US1 independently functional — every team groups
correctly, excluded sports are invisible, field hockey shows the right
state.

---

## Phase 4: User Story 2 — Administrator Enters Fall-Team Rosters (Priority: P1) 🎯 MVP part 2 [CODE]

**Goal**: a new admin screen to add/edit/remove roster entries
(one-at-a-time), for all six fall teams.

**Independent Test**: quickstart.md Scenario 2 (steps 1-2 only — bulk
import and search/reuse land in US7).

### Tests for User Story 2

- [x] T017 [P] [US2] [CODE] Contract test for `POST /api/admin/rosters`
      (one-at-a-time create) in `tests/contract/roster-create.test.ts`
      (`contracts/roster-admin.md`)
- [x] T018 [P] [US2] [CODE] Integration test: adding an athlete via the
      admin screen makes them appear on the team's public roster page, in
      `tests/integration/roster-entry.test.ts`

### Implementation for User Story 2

- [x] T019 [US2] [CODE] Implement `lib/db/roster-admin.ts`:
      `createRosterEntry` (one-at-a-time, no search/reuse yet — that's US7),
      `editRosterEntry`, `removeRosterEntry`, each writing a
      `ContributionRecord` (ARCH-002)
- [x] T020 [US2] [CODE] Implement `POST /api/admin/rosters` route in
      `app/api/admin/rosters/route.ts` per `contracts/roster-admin.md`
      (create-only for now)
- [x] T021 [US2] [CODE] Build `app/admin/(protected)/rosters/page.tsx`:
      team picker, one-at-a-time add-athlete form (name + grade select),
      edit/remove per existing entry — reuses the existing card-shell/button
      vocabulary (FR-043), mobile vs. desktop layouts per FR-044/`docs/v2/
v2-design.md`
- [x] T022 [US2] [CODE] Add "Rosters" link to the admin nav bar (T010) now
      that `/admin/rosters` exists

**Checkpoint**: US1 + US2 — an administrator can build a full fall roster
one athlete at a time; it's visible publicly.

---

## Phase 5: User Story 7 — Season/Team Setup, Bulk Import, Dedup, Dashboard (Priority: P1) [CODE]

**Goal**: extends US2's screen with season/team creation, bulk CSV
import, athlete search/reuse, and a roster-completion dashboard — the
full admin surface an administrator uses every season, not just this one.

**Independent Test**: quickstart.md Scenario 2 (steps 3-4) + Scenario 3.

**Depends on**: Phase 4 (US2) — this extends the same screen/route.

### Tests for User Story 7

- [x] T023 [P] [US7] [CODE] Contract test for `POST /api/admin/
rosters/bulk` (per-line result list, one malformed line among valid
      ones) in `tests/contract/roster-bulk.test.ts`
- [x] T024 [P] [US7] [CODE] Contract test for `GET /api/admin/
rosters/search` (exact match, no-match, 2+-ambiguous-treated-as-no-match)
      in `tests/contract/roster-search.test.ts`
- [x] T025 [P] [US7] [CODE] Contract test for `POST /api/admin/
season-teams` (create, duplicate rejection, invalid-sport rejection,
      on-demand revalidation) in `tests/contract/season-team-create.test.ts`
- [x] T026 [P] [US7] [CODE] Integration test: roster-completion dashboard
      correctly lists a zero-entry team as "needs a roster" and shows positive
      confirmation copy once all teams have ≥1 entry, in `tests/integration/
roster-dashboard.test.ts`

### Implementation for User Story 7

- [x] T027 [US7] [CODE] Add `searchAthlete` to `lib/db/roster-admin.ts`:
      exact case-insensitive, whitespace-trimmed name+grade match; 2+ matches
      treated as no-match (FR-022, Section 2A) — depends on T019
- [x] T028 [US7] [CODE] Implement `GET /api/admin/rosters/search` route
      per `contracts/roster-admin.md`
- [x] T029 [US7] [CODE] Wire the search/reuse suggestion card into
      `app/admin/(protected)/rosters/page.tsx`'s one-at-a-time form: fires on
      name-blur/debounce + grade filled; "Use existing" immediately adds and
      clears the form, "Create new instead" dismisses (FR-022 AMENDED,
      `docs/v2/v2-design.md`)
- [x] T030 [US7] [CODE] Add `bulkImportRoster` to `lib/db/roster-admin.ts`:
      per-line independent validation and commit — each row's own writes
      (Athlete + RosterEntry) are one short transaction, but the batch as a
      whole is deliberately NOT one transaction (ARCH-005/006-compliant per
      plan.md's Constitution Check, not an exception to it — a bad row must
      not block valid ones, FR-021), returns the per-line result list — no
      search/reuse step
- [x] T031 [US7] [CODE] Implement `POST /api/admin/rosters/bulk` route
- [x] T032 [US7] [CODE] Add the one-at-a-time/bulk-paste segmented toggle
      and bulk-paste textarea + line-by-line result list to `rosters/page.tsx`
      (FR-021 AMENDED)
- [x] T033 [US7] [CODE] Add `createSeasonTeam` to `lib/db/
season-team-admin.ts`: validates sport/gender against `schoolConfig`,
      creates/reuses `Season` by `(label, seasonType)`, creates `Team`, calls
      `safeRevalidatePath` for the affected public pages (FR-019, FR-020
      AMENDED)
- [x] T034 [US7] [CODE] Implement `POST /api/admin/season-teams` route
- [x] T035 [US7] [CODE] Add the "add a team" action + inline "created and
      live" success message (no redirect) to `rosters/page.tsx`
- [x] T036 [US7] [CODE] Add `getRosterDashboard` to `lib/db/
roster-admin.ts`: groups every Team by zero vs. ≥1 `RosterEntry`
      (FR-023)
- [x] T037 [US7] [CODE] Implement `GET /api/admin/rosters/dashboard`
      route
- [x] T038 [US7] [CODE] Add the dashboard section to `rosters/page.tsx`:
      "Needs a roster"/"Started" grouped team pills, positive confirmation
      copy when empty, each pill clickable to jump into that team's entry
      form pre-selected (FR-023 AMENDED, design review Pass 7)

**Checkpoint**: US1, US2, US7 complete — the full P1 season/roster
foundation spec.md's own priority rationale names (User Story 8's "Why
this priority" explicitly calls this the blocking prerequisite).

---

## 🛑 Human Review Gate 2 — P1 Admin Foundation Complete (US1 + US2 + US7)

**Why here**: this is the actual season-prep workflow the founder will
use every fall — the highest-value point to confirm the real admin UI
works before building the higher-risk sync pipeline on top of it
(constitution PROC-038, same reasoning as 001's Gate 2 for its MVP core
loop).

**Verification checklist**:

- [x] All US1/US2/US7 automated tests pass (`npm test`) — 120/120
- [x] Manually walk quickstart.md Scenarios 1-3 against a real or seeded
      season, using a real browser — verified via a running dev server:
      /teams season grouping, roster admin create/edit/remove/search/bulk
      round-trips, dashboard, and season/team creation all confirmed working
- [x] Manually verify the mobile hamburger nav (FR-044/FR-045): Escape
      closes it, focus returns to the toggle, focus is trapped while open —
      **found and fixed a real bug here**: native `<dialog>` doesn't wrap Tab
      back into itself (escapes to browser chrome); added an explicit
      keydown trap, verified with a new Playwright e2e test
      (`tests/e2e/admin-nav.spec.ts`)
- [x] Manually verify the search/reuse suggestion card appears and "Use
      existing" doesn't create a duplicate `Athlete` row — covered by
      `tests/contract/roster-create.test.ts`'s reuseAthleteId test and a
      live round-trip via the search endpoint
- [x] Confirm a newly-created Team is visible on its public page
      immediately (no ISR wait) — SC-008 — verified live: POST
      `/api/admin/season-teams` then an immediate `/teams` fetch showed the
      new team with no delay

**Commands to run**:

```bash
npm test
npm run dev   # manual walkthrough
```

**What blocks this gate**: any failing test, a duplicate Athlete created
via the "Use existing" path, or a newly-created Team not appearing
without a manual refresh/wait.

**Required before human approval**: commit all work up to this point
(constitution PROC-040).

---

## Phase 6: User Story 3 — Stats Crew Records a Rugby Box Score (Priority: P2) [CODE]

**Goal**: a Rugby stat shape and entry form, reusing the existing
flat-field pattern end-to-end.

**Independent Test**: quickstart.md Scenario 4.

### Tests for User Story 3

- [x] T039 [P] [US3] [CODE] Contract test: submitting tries/conversions/
      penalty-goals for a Rugby game via `POST /api/entry/[gameId]` in
      `tests/contract/rugby-entry.test.ts`, including an all-zero submission
      (Edge Cases)
- [x] T040 [P] [US3] [CODE] Unit test: `buildStatRows("rugby", ...)` and
      `sumFlatRows` rollup for Rugby fields, in `tests/unit/stat-shapes.test.ts`
      and `tests/unit/rollup.test.ts`

### Implementation for User Story 3

- [x] T041 [US3] [CODE] Add `"rugby"` to `StatShape` in
      `config/school.config.ts`; map `statShapeBySport.rugby = "rugby"` —
      depends on T003 (Rugby `SportName` already added there)
- [x] T042 [US3] [CODE] Add `buildFlatNumericRows`-based `RUGBY_FIELDS =
["tries", "conversions", "penaltyGoals"]` case to `lib/db/
stat-shapes.ts`'s `buildStatRows`
- [x] T043 [US3] [CODE] Add the matching `selectRugbyRows` +
      `summarizeShapeForAthlete` case to `lib/rollup/index.ts`
- [x] T044 [US3] [CODE] Add a `rugby` entry to `FLAT_SHAPE_FIELDS` in
      `app/entry/[gameId]/field-descriptors.ts` (Tries, Conversions, Penalty
      Goals) — zero new UI component, per research.md #3's established reuse
      pattern

**Checkpoint**: US1, US2, US3, US7 complete — Rugby games can be fully
transcribed end-to-end, same flow as every other sport.

---

## Phase 7: User Story 8 — Swim/Track Results Sync Automatically (Priority: P2) [CODE]

**Goal**: SwimCloud (swim & dive) and MileSplit (cross country,
indoor/outdoor track) ongoing weekly sync, diving's new stat shape, the
`stats_synced` status, the sync lock, sync-health alerting, and the
human correction/gap-fill edit path once a game has synced (FR-047).

**Independent Test**: quickstart.md Scenarios 5, 6, 7, 8, 9.

**Note**: adapters are built and tested against a **fake**
`ExternalStatSource` in this phase — real SwimCloud/MileSplit markup
integration happens after Phase 8 (URL resolution) resolves real URLs,
matching `research.md` #2's "same accepted approach as the still-stubbed
MaxPreps adapter" decision.

### Tests for User Story 8

- [x] T045 [P] [US8] [CODE] Unit test: `sync_status` atomic lock
      acquisition (`UPDATE ... WHERE locked_at IS NULL`) correctly serializes
      two concurrent callers — one succeeds, one gets zero rows — in `tests/
unit/sync-lock.test.ts` (research.md #1)
- [x] T046 [P] [US8] [CODE] Integration test: a fake `ExternalStatSource`
      result matching an existing Game attaches stats and sets
      `stats_synced`; a result with no matching Game creates nothing, in
      `tests/integration/stat-sync.test.ts` (SC-013, FR-027/028)
- [x] T047 [P] [US8] [CODE] Integration test: the 3 call sites (AI search
      context, public box-score page, admin games list) correctly treat
      `stats_synced` as "has stats," in `tests/integration/
stats-synced-gating.test.ts` (`contracts/stat-sync.md`)
- [x] T048 [P] [US8] [CODE] Regression test (IRON RULE): restructured
      `syncTeamSchedule`/`upsertGame` proves the existing single-cron-trigger
      behavior from 001 is unchanged, in `tests/integration/scraper.test.ts`
- [x] T049 [P] [US8] [CODE] Integration test: a human edit of a
      `stats_synced` game via the FR-047 flow succeeds, keeps status
      `stats_synced` (not `corrected`), and survives a later re-sync of the
      same event without being overwritten, in `tests/integration/
synced-game-edit.test.ts` (`contracts/stat-sync.md` "Sync vs. edit
      precedence")
- [x] T050 [P] [US8] [CODE] Integration test: `/entry/[gameId]` returns
      404/blocked for a `no_data_available` game on one of the 4 auto-synced
      sports; `EditGameButton` does not render for it, in `tests/
integration/entry-page-eligibility.test.ts` (FR-031, FR-047)

### Implementation for User Story 8 — Schema & Status Machine

- [x] T051 [US8] [CODE] Document Belmont's indoor track standard event
      list (excludes events requiring outdoor space, e.g. throws/some jumps;
      adds indoor-specific events, e.g. a 55m/300m dash), distinct from the
      existing outdoor list, in `schema/design-notes.md` (mirrors 001's T011
      precedent) — FR-003 (AMENDED): validates/labels what the MileSplit sync
      (T059/`stat-sync.ts` and T081's real parser) produces; drives no
      manual entry-form UI since none exists for track under this feature
      (closes `/speckit-analyze` finding E1)
- [x] T052 [US8] [CODE] Add `"diving"` to `StatShape` in
      `config/school.config.ts`
- [x] T053 [US8] [CODE] Extend `GameStatus` type in `lib/game/
effective-status.ts` to include `no_data_available`, `stats_synced`;
      add their labels ("No data available", "Auto-synced") to `lib/game/
labels.ts` (FR-034, FR-036)
- [x] T054 [US8] [CODE] Update the 3 call sites named in `contracts/
stat-sync.md`: `lib/ai-search/context.ts:42`, `app/(public)/box-score/
[gameId]/page.tsx:54`, `app/admin/(protected)/games/page.tsx`'s
      `STATUS_ORDER`/`groupByStatus` — each also accepts `stats_synced`
      (FR-036)
- [x] T055 [US8] [CODE] Add `buildDivingRows` (mirrors
      `buildSwimmingRows`, substitutes `judgedScore` for `timeSeconds`) to
      `lib/db/stat-shapes.ts`; add matching `selectDivingLog` to `lib/rollup/
index.ts`

### Implementation for User Story 8 — Sync Pipeline

- [x] T056 [US8] [CODE] Implement `lib/scraper/sync-lock.ts`: `acquireLock`
      (conditional UPDATE), `releaseLock`, `recordSuccess` against
      `sync_status` (research.md #1)
- [x] T057 [US8] [CODE] Restructure `syncTeamSchedule`/`upsertGame` in
      `lib/scraper/sync.ts` for per-row failure isolation (FR-046) — depends
      on T048's regression test existing first
- [x] T058 [US8] [CODE] Add `ExternalStatSource`/`ExternalStatResult` to
      `lib/scraper/types.ts` per `data-model.md` (FR-035)
- [x] T059 [US8] [CODE] Implement `lib/scraper/stat-sync.ts`: matches by
      `(team, date)`, never creates a Game, applies the sync-vs-edit
      precedence rule (`contracts/stat-sync.md`), spaced by FR-048's fixed
      request delay — depends on T058
- [x] T060 [P] [US8] [CODE] Stub `lib/scraper/swimcloud-source.ts`
      implementing `ExternalStatSource` (KNOWN GAP pattern, matching
      `maxpreps-source.ts` — real markup parsing deferred to Phase 8, closed
      by US9's T085)
- [x] T061 [P] [US8] [CODE] Stub `lib/scraper/milesplit-source.ts`
      implementing `ExternalStatSource` (same KNOWN GAP pattern; per-meet
      enumeration logic per CEO review cross-model tension 3)
- [x] T062 [US8] [CODE] Implement `POST /api/admin/sync/[source]`
      (manual trigger, lock-guarded, inline success/failure) and `GET /api/
admin/sync/status` per `contracts/sync-status.md`
- [x] T063 [US8] [CODE] Implement `/api/cron/sync-swimcloud` and `/api/
cron/sync-milesplit` routes (`CRON_SECRET`-guarded, same pattern as
      `/api/cron/sync-schedule`); add both to `vercel.json`'s `crons` array
      on a weekly schedule (FR-029)

### Implementation for User Story 8 — Admin UI & Entry-Form Extension

- [x] T064 [US8] [CODE] Build `app/admin/(protected)/sync/page.tsx`:
      SwimCloud/MileSplit manual-trigger buttons with inline loading/success/
      failure state, sync-health warning banner (FR-030 AMENDED, FR-038
      AMENDED, `docs/v2/v2-design.md`)
- [x] T065 [US8] [CODE] Add "Sync" link to the admin nav bar (T010) now
      that `/admin/sync` exists
- [x] T066 [US8] [CODE] Add `"diving"` as a third `EventFieldsProps`
      shape value in `app/entry/[gameId]/event-fields.tsx`: no time/distance
      toggle, value label becomes "Judged Score" (research.md #3); add
      `"diving"` to `entry-form.tsx`'s `EVENT_SHAPES`
- [x] T067 [US8] [CODE] Add the FR-047 eligibility check to `lib/db/
entry-page-data.ts`: for the 4 auto-synced sports, return `null` when
      `gameStatus` is `no_data_available` (or `scheduled`, meaning never
      synced) — allowed when `stats_synced`
- [x] T068 [US8] [CODE] Update `EditGameButton` (or its call sites) to
      not render for a `no_data_available`/never-synced game on the 4
      auto-synced sports (FR-047, mirrors T067's page-level check as
      defense-in-depth at the link level)
- [x] T069 [US8] [CODE] Update `lib/db/box-score.ts`'s write path: for a
      `stats_synced` game, an edit keeps status `stats_synced` (not
      `corrected`) — sport/current-status-aware branch, per `contracts/
stat-sync.md`'s divergence note
- [x] T070 [US8] [CODE] Update the box-score page to render swimming and
      diving as two independent sections for swim & dive games (FR-037)

**Checkpoint**: All P1/P2 user stories complete — the full live-season
feature set works against a fake external source; only real-site
integration and historical backfill remain.

---

## 🛑 Human Review Gate 3 — Sync Pipeline & Status Machine (US3 + US8)

**Why here**: this phase changes a status enum 3 existing, already-live
001 features gate on (AI search, public box score, admin games list) and
introduces the one pipeline in the app with zero human fallback (FR-031)
— the highest blast-radius phase in this feature (constitution
PROC-038).

**Verification checklist**:

- [x] All US3/US8 automated tests pass, including T048's IRON RULE
      regression test and T045's concurrent-lock test — 146/146
- [x] Manually confirm a fake-source sync attaches stats to an existing
      game and does NOT create a new Game row (SC-013) — proven by
      `tests/integration/stat-sync.test.ts` directly (asserts exactly 1 Game
      row exists after a non-matching result is processed) and cross-checked
      live via direct DB seeding for the dual-section box-score check below
- [x] Manually confirm a `no_data_available` game shows no PIN-entry
      affordance anywhere on the public site, and `/entry/[gameId]` itself
      blocks it — verified live: no edit button on the box-score page, and
      `/entry/[gameId]` returns a real 404
- [x] Manually confirm a `stats_synced` game IS editable via its PIN, and
      a re-sync afterward does not silently overwrite the human's correction
      — verified live via the real HTTP entry flow (PIN-verify → correct a
      track result → status stayed `stats_synced`, corrected value persisted
      in the DB); the re-sync-doesn't-overwrite half is proven by
      `tests/integration/synced-game-edit.test.ts` calling the exact same
      `syncStatsForTeam` function the real cron/manual-trigger route calls
- [x] Manually trigger two concurrent manual syncs for the same source —
      confirm the second is rejected with the clear message, not raced —
      **note**: a live curl-based concurrent-trigger attempt didn't reliably
      reproduce the race (bash's `&` backgrounding isn't fast enough against
      a near-instant no-op sync with no real URLs configured yet). The
      underlying mechanism is proven deterministically instead by
      `tests/integration/sync-lock.test.ts`'s `Promise.allSettled` test
      (one of two concurrent `acquireLock` calls throws `SyncInProgressError`)
      — the HTTP route is a thin wrapper with no additional logic to verify
      live once Phase 8 provides real URLs to sync against
- [x] Confirm the swim & dive box score renders swimming and diving as
      two visually independent sections — verified live: both "Swimming"
      and "Diving" headings and their respective events render

**Commands to run**:

```bash
npm test
```

**What blocks this gate**: any failing test, any sync creating a
duplicate/new Game, or any evidence a re-sync can silently clobber a
human's FR-047 correction.

**Required before human approval**: commit all work up to this point
(constitution PROC-040).

---

## Phase 8: Real Source URL Resolution [HUMAN]

**Purpose**: resolve Belmont's real MaxPreps, MileSplit, and SwimCloud
team/meet-page URLs for every in-scope sport/gender combination (FR-017,
SC-003 — reworded during `/speckit-clarify` round 2 to match FR-017's own
timing) — deliberately deferred out of `/speckit-plan` (research.md #5)
to its own dedicated task, matching `docs/v2/v2-ceo-review.md` Step 0E
Hour 4-5's framing as "Slice 3's actual first task." AI-assisted research
(e.g. searching each site) is fine, but a human confirms each resolved
URL actually points to Belmont's real team page before it's committed to
config — wrong URLs mean silently scraping the wrong school's data.

- [x] T071 [HUMAN] Resolve and verify Belmont's real MaxPreps team-page
      URLs (from `https://www.maxpreps.com/ma/belmont/belmont-marauders/`)
      for every sport/gender in FR-012's scope; record each in
      `config/school.config.ts`'s `maxPrepsTeamUrl` field — founder supplied
      9 sport URLs (2026-09-10), cross-checked via AI-assisted research
      against MaxPreps directly per this task's own allowance, surfaced 4
      discrepancies to the founder for explicit confirmation (girls hockey,
      rugby, girls tennis, cross-country/boys-swim's missing pages) before
      anything was committed to config. `SportOffering` gained
      `maxPrepsTeamUrlByGender` (real gap found: 6 of these sports have
      distinct boys/girls MaxPreps pages, which the original single-URL
      field couldn't represent) — see spec.md's new "Session 2026-09-10
      (Phase 8 T071/T072/T073 URL resolution)" Clarifications entry for the
      full Q&A
- [x] T072 [HUMAN] Resolve and verify Belmont's real MileSplit team/
      meet-page URLs for cross country, indoor track, and outdoor track
      (boys and girls); record in a new `config/school.config.ts` field
      (`mileSplitTeamUrl` or equivalent — add the field as part of this task)
      — one shared team page covers all 6 sport/gender combinations (founder
      confirmed no further subdivision exists)
- [x] T073 [HUMAN] Resolve and verify Belmont's real SwimCloud team-page
      URL(s) for boys/girls swim & dive; record in a new
      `swimCloudTeamUrl` config field — one shared team page covers both
      genders

**Amendment (founder decision 2026-09-10, not part of the original T071-
T073 scope)**: URL resolution found Belmont has no MaxPreps page at all
for cross country (either gender) or boys swim & dive — the original
FR-027/028 design ("MaxPreps is the sole Game-creator for every sport")
would leave these 2 teams with no Game rows ever. Fixed via
`createGameIfMissing` in `lib/scraper/stat-sync.ts` (config-driven off
`resolveMaxPrepsUrl` returning null, not sport-hardcoded) — see
`contracts/stat-sync.md`'s amended section and the new unit/integration
tests in `tests/unit/school-config.test.ts` and
`tests/integration/stat-sync.test.ts`. `npm run typecheck` and the full
`npm test` suite pass after this change (146 → 150 tests).

**Validation** (Human): every in-scope sport/gender combination has a
real, founder-confirmed source URL, or an explicit, founder-approved
`null` (rugby — MaxPreps page exists but is a permanently empty
template; girls tennis — no MaxPreps page, team confirmed to exist) in
`config/school.config.ts` — SC-003 met for the confirmable set; no
lingering placeholder values remain.

---

## Phase 9: User Story 5 — Fans See Last Year's Final Scores (Priority: P3) [CODE]

**Goal**: one-time MaxPreps historical backfill of 2025-26 final scores.

**Independent Test**: quickstart.md (001-style backfill scenario, per
User Story 5's Independent Test in spec.md).

**Depends on**: Phase 8 (T071) for real URLs.

### Tests for User Story 5

- [x] T074 [P] [US5] [CODE] Integration test: backfill inserts a
      `final_score_only` game with score/opponent/date and no duplicate when
      re-run, in `tests/integration/maxpreps-backfill.test.ts` (FR-014,
      FR-026)
- [x] T075 [P] [US5] [CODE] Integration test: a team whose page can't be
      parsed is skipped with a logged failure; the rest of the run completes
      (FR-016), in the same file

### Implementation for User Story 5

- [x] T076 [US5] [CODE] Implement the real MaxPreps HTML parser in
      `lib/scraper/maxpreps-source.ts` (closes 001's own KNOWN GAP, now that
      T071 provides real markup to build against) — **superseded the KNOWN
      GAP note's "client-rendered app" assumption**: Belmont's real pages are
      Next.js-SSR'd with a `__NEXT_DATA__` script tag, so a plain `fetch`
      sees full schedule data, no headless browser needed (verified via
      direct `curl` against real Belmont URLs, Phase 9 2026-09-10). The
      embedded `contests` JSON is itself an undocumented, unlabeled
      positional-tuple format — rather than parse it by index (fragile,
      unverifiable), the parser extracts MaxPreps's own human-readable
      per-game description sentence and parses that instead (more stable:
      it's rendered to real users). Validated against 2 real fixture pages
      (`tests/fixtures/maxpreps-soccer-25-26.html`,
      `maxpreps-soccer-current.html`, both `__NEXT_DATA__`-only, page chrome
      stripped) in `tests/unit/maxpreps-parser.test.ts` — 8/8 assertions
      pass, including the subject-orientation home/away inversion and
      winner-score-first cases found during manual verification.
- [x] T077 [US5] [CODE] Seed 2025-26-scoped `Season`/`Team` rows for
      every backfill-target team across all three historical sources —
      MaxPreps, MileSplit, and SwimCloud (`docs/v2/v2-ceo-review.md`'s "Slice
      3 sequencing gap" finding — Hour 1's seeding created _current_-season
      rows only, not 2025-26 ones; broadened during `/speckit-plan` re-run so
      US6/US9 don't need their own duplicate seeding tasks) —
      `scripts/seed-2025-26-season-teams.ts`, run via `npm run
seed:2025-26-season-teams`
- [x] T078 [US5] [CODE] Implement `scripts/backfill-maxpreps.ts`: one-time/
      on-demand (FR-015), `(team, date, opponent)` dedup key (FR-026), FR-048
      request-pacing delay, end-of-run summary log (`docs/v2/v2-ceo-review.md`
      Section 8A) — business logic in `lib/scraper/maxpreps-backfill.ts`
      (testable against a fake `ExternalScheduleSource`, mirrors `sync.ts`'s
      pattern), script is a thin CLI wrapper, run via `npm run
backfill:maxpreps`

**Amendment (not part of the original T074-T078 scope, found while
implementing them)**: FR-012/FR-018 both presuppose a final score is
storable, but no column or UI for one ever existed (Phase 3/US1 added
only the `final_score_only` status/label). Added `game.team_score`/
`game.opponent_score` (nullable), wired through the MaxPreps schedule
sync and both public read paths, rendered on the box-score and team
schedule pages — see `data-model.md`'s Game entity section and the
separate commit "Add final-score storage, completing FR-012/FR-018's
score requirement." Auto-advancing `game_status` to `final_score_only`
on the _ongoing_ sync is scoped to `NO_STAT_ENTRY_SPORTS` (field hockey)
only, to avoid short-circuiting other sports' real crew stat-entry flow;
the backfill script sets it directly for its own full FR-012 scope
regardless of sport, since a backfilled historical game never gets crew
entry.

**Checkpoint**: US5 complete — 2025-26 final scores visible for every
MaxPreps-in-scope team, pending an actual `npm run backfill:maxpreps`
run against production data (this phase built and tested the mechanism;
running it for real is an operational step, not a code task).

**Amendment (Gate 4 real run, 2026-09-14)**: the first live run against
Belmont's actual data found 2 real bugs the fixture-based tests hadn't
caught, both fixed and covered by new regression fixtures/tests before
re-running for real:

1. MaxPreps uses sport-appropriate terminology throughout, not just
   "match" — field hockey/lacrosse/ice hockey/baseball/softball all use
   "game" in both the description sentence and the contest URL path
   (`/game/...`, not `/match/...`). The original soccer-only-validated
   regex/URL pattern silently returned zero games for 5 of FR-012's 9
   sports on the first run. Fixed; `tests/fixtures/
maxpreps-field-hockey-25-26.html` now covers it.
2. A team with literally no schedule ever entered on MaxPreps (tennis,
   rugby) gets served an older fallback page template with no
   `__NEXT_DATA__` at all — originally treated as a parse failure
   (throw + alert) instead of a legitimate zero-games result. Fixed
   (matches on "have any schedule data," not on the contraction, since
   the real page HTML-entity-encodes the apostrophe); `tests/fixtures/
maxpreps-tennis-no-schedule-data.html` covers it.

Re-run after both fixes: 0 failed teams, 157 total games across 11 of 12
MaxPreps-in-scope teams (boys tennis correctly resolved to 0 games, not
a failure — genuinely no MaxPreps data exists for it).

---

## Phase 10: User Story 6 — Fans/Recruiters See Last Year's Track/XC Results (Priority: P3) [CODE]

**Goal**: one-time MileSplit historical backfill of individual 2025-26
event results.

**Independent Test**: spec.md User Story 6's Independent Test.

**Depends on**: Phase 8 (T072) for real URLs.

### Tests for User Story 6

- [x] T079 [P] [US6] [CODE] Integration test: backfill inserts individual
      per-athlete event results attributed to the correct season/team, in
      `tests/integration/milesplit-backfill.test.ts`
- [x] T080 [P] [US6] [CODE] Integration test: a meet whose page can't be
      parsed is skipped with a logged failure; the rest of the run completes
      (FR-016)

### Implementation for User Story 6

- [x] T081 [US6] [CODE] Implement the real MileSplit HTML parser in
      `lib/scraper/milesplit-source.ts` (closes T061's stub), enumerating
      every meet a team attended in 2025-26 (not one URL per team — CEO
      review cross-model tension 3); validates event names/types against
      T051's documented indoor/outdoor event lists (FR-003) — **MileSplit's
      team page turned out to be genuinely client-rendered (unlike MaxPreps),
      with no embedded JSON on the page itself.** Found the real underlying
      JSON API by reading MileSplit's own frontend JS
      (`js.sp.milesplit.com/ms18/teams/index.js`,
      `drivefaze/meets/loadResultsNew.js`): `GET /api/v1/teams/{id}/
schedules?season={cc|indoor|outdoor}&year={YYYY}` for the meet list
      (each flagged `hasResults`), then for each meet with results, its
      `/results` HTML page embeds a `meetResultFiles` array (one per
      division), and `GET /api/v1/meets/{id}/performances?resultsId={fileId}
&fields=...` returns cleanly labeled per-athlete rows (`eventName`,
      `mark`, `units`, `place`, `teamName`) — far more reliable than
      MaxPreps's undocumented positional tuples, once the right `fields`
      list was found (omitting it silently drops `eventName`/`mark`).
      Distance-vs-time is detected from `mark`'s format (contains "-" →
      feet-inches, e.g. "6-4"), not a hardcoded event-name list. **New unit
      decision**: no existing app convention for a "distance" result's unit
      existed (track has never had a manual-entry form per FR-003's
      amendment, so nothing to match) — chose decimal feet, documented in
      `lib/scraper/milesplit-source.ts`'s module comment. Validated against
      3 real fixtures (`tests/fixtures/milesplit-*`) in `tests/unit/
milesplit-parser.test.ts` — 9/9 assertions pass.
- [x] T082 [US6] [CODE] Implement `scripts/backfill-milesplit.ts`:
      one-time/on-demand, individual per-athlete results (event,
      time/distance, place), same dedup/skip/summary pattern as T078, FR-048
      pacing — business logic in `lib/scraper/milesplit-backfill.ts`, reuses
      `stat-sync.ts`'s `attachAthleteResult`/`matchRosterAthleteByName`
      (exported for this purpose) so the per-sport stat-table write logic
      isn't duplicated; unlike `stat-sync.ts`'s ongoing sync, this DOES
      create a Game when none exists yet (`contracts/stat-sync.md`'s
      documented FR-014 vs. FR-027/028 divergence), run via `npm run
backfill:milesplit`

**Checkpoint**: US6 complete, pending an actual `npm run
backfill:milesplit` run against production data (built and tested the
mechanism; running it for real is an operational step).

**Amendment (Gate 4 real run, 2026-09-14)**: 2 real findings from the
first live run, both fixed before the real re-run:

1. A meet's result files are grouped by division/level, not strictly by
   gender — a dual meet posts both genders' races to the same meet, and
   `fetchResults` never actually used its own `gender` parameter to
   filter rows. Every call pulled in both genders' Belmont athletes
   regardless of which was requested. Fixed by filtering on each row's
   own `gender` field ("M"/"F"); `tests/unit/milesplit-parser.test.ts`
   now has an explicit regression test for it.
2. **Bigger finding**: 0 of ~5,000 athlete-name-match attempts on the
   first real run succeeded — the 2025-26 historical teams
   `seed-2025-26-season-teams.ts` creates have zero roster entries
   (FR-008 scoped roster entry to current teams only), so every
   MileSplit-reported name had nothing to match against. Founder
   decision (2026-09-14, not part of the original US6 scope): rather
   than silently discard this data or auto-create Athlete records with
   no human review, unmatched results are now held in a new
   `game_pending_result` table and resolved via a new
   `/admin/backfill-review` screen ("Create & attach" or "Ignore" per
   athlete name) — see `schema/pending-result.ts` and `lib/db/
backfill-review.ts` for the full design. Not part of T079-T082's
   original scope; added as its own commit.

**Operational note discovered running this phase for real**: `npm test`
wipes the shared dev DB (no separate test DB — `tests/helpers/db.ts`'s
`resetDb()` runs against the same database the backfill scripts write
to). Running the test suite after a real backfill run silently erases
it, including the Season/Team rows themselves. Real backfill runs
(`seed:2025-26-season-teams` → `backfill:maxpreps` →
`backfill:milesplit`) must be the last step, with no `npm test` run
afterward in the same session.

---

## Phase 11: User Story 9 — Fans See Last Year's Swim & Dive Results (Priority: P3) [CODE] — 🚫 BLOCKED

**Status (2026-09-11): not built, founder decision to accept as a known
gap.** SwimCloud's real pages sit behind Cloudflare's active
bot-management JS challenge — confirmed via direct request (including
with realistic browser headers): every request returns 403 with
`Cf-Mitigated: challenge`. A server-side `fetch()` call, which is how
this app's entire scraper architecture works (and must work, to run on
Vercel's serverless functions), cannot pass a JS challenge — this isn't
a markup-parsing problem T085/T086 could solve, it's an access problem
upstream of parsing. See spec.md's "Session 2026-09-11 (Phase 11
blocker)" Clarification and `TODOS.md`'s tracking entry (options
considered: headless browser for a one-time manual run, a paid
anti-bot-bypass service, or accept the gap — founder chose the latter).
This also leaves Phase 7's `swimcloud-source.ts` stub (T060) unclosed —
swim & dive currently has no working data path at all (FR-031 already
blocks manual entry, and the sync can't run either).

**Goal**: one-time SwimCloud historical backfill of individual 2025-26
swimming and diving results. Added during `/speckit-clarify` round 2 to
close a coverage gap `/speckit-analyze` found: FR-033 (this backfill)
had a functional requirement but no User Story and zero tasks.

**Independent Test**: spec.md User Story 9's Independent Test.

**Depends on**: Phase 8 (T073) for real URLs.

### Tests for User Story 9

- [ ] T083 [P] [US9] [CODE] BLOCKED — Integration test: backfill inserts
      individual swimming (time) and diving (judged score) results
      attributed to the correct season/team, no duplicate when re-run, in
      `tests/integration/swimcloud-backfill.test.ts` (FR-014, FR-026,
      FR-033)
- [ ] T084 [P] [US9] [CODE] BLOCKED — Integration test: a team whose
      SwimCloud page can't be parsed is skipped with a logged failure; the
      rest of the run completes (FR-016), in the same file

### Implementation for User Story 9

- [ ] T085 [US9] [CODE] BLOCKED — Implement the real SwimCloud HTML
      parser in `lib/scraper/swimcloud-source.ts` (closes T060's stub from
      US8), now that T073 provides real markup to build against — shared
      adapter with US8's ongoing sync (`contracts/stat-sync.md` notes the
      two different consumers of this one adapter)
- [ ] T086 [US9] [CODE] BLOCKED — Implement `scripts/backfill-swimcloud.ts`:
      one-time/on-demand, final individual results only (event, time or
      judged score, place — FR-033), `(team, date, opponent)` dedup key
      (FR-026), FR-048 request-pacing delay, end-of-run summary log — same
      pattern as T078/T082, but unlike US8's `stat-sync.ts` this script DOES
      create Game rows for played games that don't yet exist (`contracts/
stat-sync.md`)

**Checkpoint**: 7 of 8 active user stories complete (US1, US2, US3, US5,
US6, US7, US8 — US4 cut, US9 blocked). US9 deferred pending a decision
on how to get past SwimCloud's Cloudflare challenge (`TODOS.md`).

---

## 🛑 Human Review Gate 4 — Historical Backfills & Pre-Launch (US5 + US6; US9 blocked)

**Why here**: this is the first point real scraping code runs against
real third-party sites — the accepted scraping-ToS risk (spec.md
Assumptions) becomes real, not hypothetical, here, and the known
duplicate-detection risk (opponent-name spelling drift, FR-026) needs a
human spot-check per its own accepted-risk framing.

**Scope note (2026-09-11)**: US9/T086 (SwimCloud backfill) is blocked —
see Phase 11's status note and `TODOS.md`. This gate covers what was
actually built (US5/MaxPreps, US6/MileSplit); the SwimCloud-specific
checklist items below are marked accordingly rather than silently
dropped.

**Verification checklist**:

- [ ] Both built backfill scripts (T078, T082) ran against real Belmont
      data; each produced its end-of-run summary — T086 N/A (blocked) —
      **DONE 2026-09-14**: MaxPreps 157 games / 0 failures across 11 of 12
      teams (boys tennis correctly resolved to 0, real MaxPreps data doesn't
      exist for it); MileSplit 67 meets / 0 failures across all 6 teams.
      Both real runs found and fixed 2 bugs each not caught by fixture-based
      tests (see Phase 9/10's Amendment notes) — re-verified clean after
      fixes, twice, since `npm test` unexpectedly wiped the DB mid-session
      (see Phase 10's Amendment).
- [x] Spot-check for duplicate games caused by opponent-name spelling
      drift (the accepted FR-026 risk) — confirm none found, or document any
      found and how they were resolved — **DONE**: queried every (team, date)
      pair for 2+ distinct opponent spellings across all 158 real games; 0
      found.
- [x] SC-004 met: final scores populated for ≥90% of Belmont's actually-
      played 2025-26 games across MaxPreps-in-scope sports — **DONE**: the
      backfill's own accounting shows 0 "no reported score" skips across
      every team once the wording-bug fix landed — effectively 100% of
      contests MaxPreps has a result for were captured.
- [x] SC-003 met for every source EXCEPT the SwimCloud/boys-swim-&-dive
      team specifically: 100% of in-scope sport/gender teams have a real,
      verified source URL (confirms Phase 8 fully completed) — the SwimCloud
      URL itself is real and verified (T073); it's _access_ to it that's
      blocked, not URL resolution, so this is an accepted exception to full
      SC-003 compliance, not a failure to resolve it
- [ ] SC-011 — N/A (blocked): cannot be verified against a real SwimCloud
      sync while that source remains blocked; Phase 7's fake-source
      integration tests are the only current coverage
- [x] Re-run `npm test` and `npx playwright test` in full — confirm no
      regression across the entire feature — **DONE**: 198/198 and 8/8,
      both clean (see the operational note in Phase 10's Amendment about
      re-running the real backfills after each full-suite run)

**Commands to run**:

```bash
npm test
npx playwright test
```

**What blocks this gate**: SC-004 not met, any unresolved duplicate-game
finding, or any remaining placeholder source URL.

**Required before human approval**: commit all work up to this point
(constitution PROC-040).

---

## Phase 12: Polish & Cross-Cutting Concerns [CODE]

**Purpose**: improvements spanning multiple user stories, deferred until
every status value and admin screen exists.

- [x] T087 [CODE] `StatusPill` 3-tier visual differentiation across all 7
      `game_status` values (maroon / gray-outline / navy) in `components/
status-pill.tsx` (FR-042) — depends on every status existing (T002,
      T013, T053) — tier-mapping logic split into `lib/game/
status-pill-tier.ts` for direct testability (see T089)
- [x] T088 [P] [CODE] Contrast-verify the new gray-outline pill and the
      amber-accented sync-health banner/suggestion card against WCAG AA
      (4.5:1), per `docs/v2/v2-design.md`'s accessibility note — computed:
      gray-700-on-white ≈10.3:1, amber-900-on-amber-50 ≈8.7:1, both clear
      the 4.5:1 minimum comfortably
- [x] T089 [P] [CODE] Unit tests for `components/status-pill.tsx`'s
      3-tier mapping, in `tests/unit/status-pill.test.ts` — tests
      `lib/game/status-pill-tier.ts`'s `tierClassName` directly rather than
      rendering the component (this project has no JSX-transform configured
      for its Vite-based test runner)
- [x] T090 [CODE] Run the full `quickstart.md` validation pass (all 11
      scenarios) end-to-end against the real dev environment — Scenarios
      1-8, 10 already verified live during Gates 1-3; Scenario 9 (StatusPill
      7-state differentiation) verified live 2026-09-14 by seeding one real
      game per status on a live team page, confirming all 3 tiers, then
      deleting the verification rows; Scenario 11 (SwimCloud) remains N/A —
      blocked (Phase 11)
- [x] T091 [P] [CODE] Update `docs/v2/v2-design.md` and `data-model.md`
      with any implementation-time deviations discovered while building
      Phases 3-11 (constitution PROC-034/035 — specs stay current) — added:
      `GamePendingResult` entity, the backfill-review screen's design note,
      the MaxPreps admin-trigger addition, T4/T5 marked done with real
      verification numbers

**Checkpoint**: Phase 12 complete — spec 002 (Full-Season Data Rollout)
is done except for the founder's own follow-up work: resolving the
449-name `/admin/backfill-review` queue, and deciding SwimCloud's
(US9) fate per the TODOS.md entry. `npm run lint`/`npm run
format`/`npm run typecheck` all clean; `npm test` 198/198; `npx
playwright test` 8/8.

**Validation** (AI): `npm test` full suite passes; `npx playwright test`
full suite passes; `npm run lint`/`npm run format`/`npm run typecheck`
all clean; quickstart.md's 11 scenarios all pass manually.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: depends on Setup — BLOCKS all user stories
- **Gate 1**: blocks Phase 3 onward
- **US1 (Phase 3), US2 (Phase 4)**: depend on Foundational; independent of
  each other
- **US7 (Phase 5)**: depends on US2 (same screen)
- **Gate 2**: blocks Phase 6 onward
- **US3 (Phase 6)**: depends on Foundational + T003's config; independent
  of US8
- **US8 (Phase 7)**: depends on Foundational; independent of US3, but
  shares the `StatusPill`/status-machine surface US3 also touches lightly
  (US3 doesn't add a new status, so no real conflict)
- **Gate 3**: blocks Phase 8 onward
- **URL Resolution (Phase 8)**: depends on Gate 3 (sync pipeline code
  exists and is reviewed before real URLs are wired in)
- **US5 (Phase 9), US6 (Phase 10), US9 (Phase 11)**: each depends on
  Phase 8's respective URL(s); independent of each other. US9 additionally
  reuses US8's `swimcloud-source.ts` stub (T060) and closes it (T085) —
  sequence US9 after Phase 7 for that reason, already satisfied since
  Phase 11 > Phase 7.
- **Gate 4**: blocks Phase 12
- **Polish (Phase 12)**: depends on every prior phase (status values,
  admin screens) existing

### Parallel Opportunities

- Within Foundational: T008 (regression test) can run parallel to T010
  (nav bar) once T007 lands
- US2 and US3 could be staffed in parallel once Gate 1 passes (US3
  doesn't depend on the admin UI), though this task list sequences US2/
  US7 first per spec.md's own P1-before-P2 priority
- Within US8: T045-T050 (tests) are parallel; T060/T061 (the two source
  stubs) are parallel
- US5, US6, and US9 (Phases 9-11) are fully independent of each other
  once Phase 8 completes — three different scrapers, three different
  data sets, though US9's real-parser task (T085) closes a stub US8
  already created (T060)

---

## Parallel Example: User Story 8 tests

```bash
# Launch all US8 tests together (different files, no shared state):
Task: "Unit test: sync_status atomic lock in tests/unit/sync-lock.test.ts"
Task: "Integration test: fake ExternalStatSource attach-only sync in tests/integration/stat-sync.test.ts"
Task: "Integration test: 3 call sites accept stats_synced in tests/integration/stats-synced-gating.test.ts"
Task: "Regression test: sync.ts restructure in tests/integration/scraper.test.ts"
Task: "Integration test: synced-game human edit + re-sync precedence in tests/integration/synced-game-edit.test.ts"
Task: "Integration test: entry-page eligibility for no_data_available in tests/integration/entry-page-eligibility.test.ts"
```

## Parallel Example: Historical backfills (Phases 9-11)

```bash
# Once Phase 8 completes, all three backfills can be staffed in parallel:
Task: "Implement real MaxPreps parser + backfill-maxpreps.ts (US5, T076/T078)"
Task: "Implement real MileSplit parser + backfill-milesplit.ts (US6, T081/T082)"
Task: "Implement real SwimCloud parser + backfill-swimcloud.ts (US9, T085/T086)"
```

---

## Implementation Strategy

### MVP First (US1 + US2 + US7)

1. Complete Phase 1 (Setup) + Phase 2 (Foundational) + Gate 1
2. Complete Phase 3 (US1) + Phase 4 (US2) + Phase 5 (US7) + Gate 2
3. **STOP and VALIDATE**: the founder can fully enter fall rosters and
   every team groups correctly — this alone is shippable value
   (matches `docs/v2/v2-ceo-review.md`'s Slice 1)

### Incremental Delivery

1. Foundational + Gate 1 → schema/config ready
2. US1 + US2 + US7 + Gate 2 → MVP (season structure + roster admin)
3. US3 + US8 + Gate 3 → live-season feature-complete (Rugby + automated
   sync), matching CEO review's Slice 2 plus the eng-review-added sync
   pipeline
4. URL Resolution + US5 + US6 + US9 + Gate 4 → historical enrichment,
   matching Slice 3 (US9 added during `/speckit-clarify` round 2)
5. Polish → production-ready

### Parallel Team Strategy

With multiple developers, once Gate 1 passes: Developer A takes US2→US7
(admin UI), Developer B takes US3 (Rugby, small/independent), Developer C
starts US8's schema/status-machine groundwork (T051-T055) which doesn't
depend on US2/US7's admin UI at all — though US8's own admin UI (T064,
`/admin/sync`) does need the nav-bar shell from T010. Once Phase 8
resolves real URLs, three developers can take US5/US6/US9 in parallel —
they touch entirely different files.

---

## Notes

- `[P]` tasks = different files, no dependencies
- `[Story]` label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing (if following TDD within a task)
- Commit after each task or logical group
- Stop at any 🛑 gate to validate independently — constitution PROC-039
  (Claude MUST NOT proceed past a Human Review Gate without explicit
  human confirmation)
- Each Human Review Gate concludes with a git commit before requesting
  approval to continue (constitution PROC-040) — this is not optional
- 4 gates total here (vs. 001's 3) reflects this feature's own
  Step-0-flagged complexity (8 distinct subsystems, `docs/v2/
v2-eng-review.md` Step 0) — gates are placed at the 4 points where
  reversibility cost is genuinely highest (schema/hard-delete, live P1
  admin surface, status-machine + zero-fallback pipeline, real
  third-party scraping), not mechanically one per phase
- This file was regenerated 2026-09-10 (`/speckit-clarify` round 2 +
  `/speckit-analyze` follow-up) to add User Story 9, FR-049's hard-delete
  task, and FR-003's previously-uncovered event-list task — task numbers
  from roughly T051 onward differ from the version this replaced
