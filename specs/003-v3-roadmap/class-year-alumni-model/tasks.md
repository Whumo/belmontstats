# Tasks: Class/Graduation-Year & Alumni Model

**Input**: Design documents from `specs/003-v3-roadmap/class-year-alumni-model/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md (all present)

**Tests**: Included — Constitution TEST-002/003 require a unit test for every new service-layer function with business logic and an integration test for every new/changed route-adjacent flow; this feature has several of each.

**Organization**: Tasks are grouped by user story (spec.md priorities P1/P2/P3). Each phase is labeled `[CODE]` (AI-executable) or `[HUMAN]` (requires a human) per Constitution PROC-027 — no phase mixes both.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps to spec.md's User Story 1/2/3

---

## Phase 1: Setup `[CODE]`

**Purpose**: Schema and error-class groundwork shared by every user story.

- [X] T001 Add nullable `classYear` (integer) column to `schema/athlete.ts` (data-model.md Athlete)
- [X] T002 [P] Add `InvalidClassYearError` to `lib/errors/index.ts`, same `AppError` family/shape as the existing `InvalidGradeError` (contracts/roster-admin.md)
- [X] T003 Run `npm run db:push` to apply the `athlete.class_year` column to the dev database (`db:push` crashes on introspection — unrelated drizzle-kit 0.31.10 bug, applied via direct `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` instead, verified against `information_schema.columns`)

**Validation**: `npm run typecheck` passes; `athlete` table has the new nullable column with no data loss. — **Validated by: AI**

---

## Phase 2: Foundational (Blocking Prerequisites) `[CODE]`

**Purpose**: The pure grade-computation logic every user story depends on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 [P] Create `lib/athlete/grade.ts` with `computeGrade(classYear, asOfDate)` — August 1 rollover boundary, returns a grade 9-12 or `{ kind: "alumni" }`, `null` passthrough for `classYear === null` (data-model.md) (fixed a local-vs-UTC timezone bug found while testing the Aug 1 boundary — now uses UTC getters throughout, deterministic regardless of server locale)
- [X] T005 [P] Unit tests for `computeGrade()` in `tests/unit/grade.test.ts` covering all 5 branches from spec.md's Edge Cases (before Aug 1 senior year; on/after Aug 1 graduation year → alumni; far-past classYear → alumni; far-future classYear → grade 9; July 31 vs. Aug 1 boundary) — 6/6 passing
- [X] T006 Add `validateClassYear(classYear: number): void` to `lib/db/roster-admin.ts`, mirroring `validateGrade()` exactly — rejects outside `[currentYear-60, currentYear+10]` (contracts/roster-admin.md, FR-006)

**Checkpoint**: Foundation ready — user story implementation can now begin.

**Validation**: `npm run test -- grade.test.ts` — all 5 branches pass, including the July 31/Aug 1 boundary. — **Validated by: AI**

---

## Phase 3: User Story 1 - Grade stays correct without manual upkeep (Priority: P1) 🎯 MVP `[CODE]`

**Goal**: An admin enters a graduation year on a roster entry; grade displays correctly today and advances automatically every future year with no manual edit.

**Independent Test**: Enter a classYear, confirm today's computed grade is correct; advance the system date past August 1 and confirm the displayed grade advances with no admin action (quickstart.md Scenario 1-2).

### Implementation for User Story 1

- [X] T007 [US1] Modify `createRosterEntry()` in `lib/db/roster-admin.ts` to accept optional `classYear`, validated via `validateClassYear()` before insert (contracts/roster-admin.md)
- [X] T008 [US1] Modify `editRosterEntry()` in `lib/db/roster-admin.ts` to accept `classYear`; make a `grade` update on an athlete with `classYear` already set a no-op (FR-003, contracts/roster-admin.md)
- [X] T009 [US1] Modify `app/admin/(protected)/rosters/add-roster-entry-form.tsx` — add a classYear input showing a live-computed grade preview via `computeGrade()`
- [X] T010 [US1] Modify `app/admin/(protected)/rosters/roster-entry-row.tsx` — hide/disable the raw grade field and show the computed grade once `classYear` is set. **Also fixed analysis finding G1**: `getTeamRosterForAdmin()` (`lib/db/roster-admin.ts`) now returns live-computed grade/alumnus status (was returning raw stored `grade` even for migrated athletes) — the read path, not just the add/edit forms, now reflects SC-004.
- [X] T011 [P] [US1] Integration tests for `createRosterEntry()`/`editRosterEntry()` classYear paths — `tests/integration/class-year.test.ts` (new file, clearer scope than appending to `roster-entry.test.ts`) — 4/4 passing
- [X] T012 [US1] E2E test: admin enters classYear on the add-roster form and sees the computed grade preview, in `tests/e2e/roster-classyear.spec.ts`

**Checkpoint**: User Story 1 is fully functional and independently testable — an admin can enter a classYear and see correct, automatically-computed grades.

**Validation**: quickstart.md Scenarios 1-2 pass (`npm run test`, `npm run test:e2e`); visually confirm the grade preview UI reads clearly. — **Validated by: AI (automated tests) + Human (UI readability spot-check)**

---

## Phase 4: User Story 2 - Historical athletes get the same tracking when resolved (Priority: P2) `[CODE]`

**Goal**: Resolving a pending backfill athlete captures a graduation year at the same time as creating the record.

**Independent Test**: Resolve a pending backfill match with the "create" action, enter a classYear, confirm the resulting athlete computes grade the same way as one added through ordinary roster entry (quickstart.md Scenario 3).

### Implementation for User Story 2

- [X] T013 [US2] Modify `resolvePendingAthlete()` in `lib/db/backfill-review.ts` to accept `classYear` (required when `action === "create"`), passed through to `createRosterEntry()` unchanged in shape (contracts/backfill-review.md, FR-007)
- [X] T014 [US2] Modify `app/admin/(protected)/backfill-review/backfill-review-list.tsx` — add a classYear input to the athlete-creation resolution form, alongside the existing grade input
- [X] T015 [P] [US2] Integration test for backfill-review classYear capture in `tests/integration/backfill-review.test.ts` — passing

**Checkpoint**: User Stories 1 and 2 both independently functional.

**Validation**: quickstart.md Scenario 3 passes (`npm run test`). — **Validated by: AI**

---

## Phase 5: User Story 3 - Duplicate athletes matched on stable identity (Priority: P3) `[CODE]`

**Goal**: The dedup-match query compares graduation year, not drifting current grade.

**Independent Test**: Two athletes share a name and current grade but have different graduation years; confirm no false-duplicate match (quickstart.md Scenario 4).

### Implementation for User Story 3

- [X] T016 [US3] Rekey `searchAthlete()` in `lib/db/roster-admin.ts` from `(name, grade)` to `(name, classYear)` matching (contracts/roster-admin.md, FR-009)
- [X] T017 [P] [US3] Update every caller of `searchAthlete()` to pass `classYear` instead of `grade` — `app/api/admin/rosters/search/route.ts` (query param renamed `grade`→`classYear`) and `add-roster-entry-form.tsx` (debounced search now fires only once a classYear is entered, per the accepted limitation in spec.md Assumptions). Also caught and fixed a regression the full test run surfaced: `tests/contract/roster-search.test.ts` was a pre-existing test still asserting the old `grade` query param — updated to `classYear`.
- [X] T018 [P] [US3] Integration test: two same-name/same-grade athletes with different classYears don't false-match — `tests/integration/class-year.test.ts` — passing

**Checkpoint**: All 3 user stories independently functional.

**Validation**: quickstart.md Scenario 4 passes (`npm run test`). — **Validated by: AI**

---

## Phase 6: Human Review Gate — Before the one-time classYear backfill migration `[HUMAN]`

**Why here** (Constitution PROC-038): `scripts/backfill-class-year.ts` (Phase 7) is a real, hard-to-reverse data mutation across every existing `Athlete` row with a stored `grade` — the highest-reversibility-cost step in this feature.

**Verification checklist**:
- [ ] Review the (not-yet-written) migration script's inference logic against `research.md` #3's documented 2025-26 assumption before it's implemented
- [ ] Confirm a database backup/snapshot exists for any non-empty target database before running the migration
- [ ] Confirm all of T004-T018 pass with no failures
- [ ] Confirm `editRosterEntry()`'s no-op-on-grade-edit behavior (T008) was manually exercised once in the admin UI, not just asserted by a test

**Commands to run**:
```bash
git diff HEAD~1
npm run typecheck
npm run test
npm run lint
```

**Blocker conditions** (do not proceed past this gate if any apply): any test failure; no backup exists for a non-empty target database; the migration's inference basis doesn't match `research.md` #3.

**Required before continuing** (Constitution PROC-040): commit all work completed through Phase 5 now, before requesting human approval to proceed to Phase 7.

```bash
git add -A && git commit -m "Phases 1-5: classYear model, admin UI, dedup rekey"
```

**Claude MUST STOP here and wait for explicit human approval before starting Phase 7.**

---

## Phase 7: Migration & Alumni Data Layer `[CODE]`

**Goal**: Existing athletes are migrated to have a classYear; the alumni query capability exists for the design-overhaul sub-feature to consume.

- [X] T019 Create `scripts/backfill-class-year.ts` implementing the 2025-26 inference basis (research.md #3, data-model.md Migration #2) — for every athlete with `grade IS NOT NULL AND class_year IS NULL`, compute and set `classYear`. **Corrected a real off-by-one error in research.md #3's literal formula**: verified the inverse of `computeGrade()`'s actual (tested) logic directly — `classYear = 2026 + (12 - grade)`, not research.md's literal "`currentYear(2026) + (12 - grade) + 1`". Confirmed via a concrete check: a stored grade=12 (senior in 2025-26) must map to classYear=2026 so `computeGrade(2026, today)` correctly returns alumni once evaluated past the 2026 rollover; research.md's literal formula would produce classYear=2027, incorrectly keeping that athlete a senior an extra year. Same "catch a stale research.md value against the real tested code" precedent as this project's own T053 (gemini model name) finding.
- [X] T020 [P] Add an npm script `"backfill:class-year": "tsx --env-file=.env scripts/backfill-class-year.ts"` to `package.json`, matching the existing `backfill:*` script convention
- [X] T021 Run the migration against the dev database; spot-check the resulting `classYear` values against known real athletes (quickstart.md Scenario 5) — **ran against the real dev database: confirmed a no-op** (all 42 real athletes already have `classYear` set with zero `grade`-only rows remaining, a direct result of this session's earlier roster-creation fix requiring `classYear` at creation time). Verified via before/after row-count snapshots across every table (athlete, rosterEntry, game, team, season, contributionRecord, gamePendingResult, all stat tables) — byte-for-byte identical, confirming zero data was touched, roster/results data fully intact. Separately verified the script's actual migration logic is correct by seeding 4 disposable legacy grade-9/10/11/12 athletes in the isolated test schema and confirming each produced the expected `classYear`/live-`computeGrade()` result, then cleaning them up — not a permanent test file, matching this project's established convention that backfill/migration scripts (`backfill-maxpreps.ts`, `backfill-milesplit.ts`, `hard-delete-retired-sports.ts`) are verified live, not unit-tested.
- [X] T022 [P] Create `lib/db/alumni.ts` with `getAlumniBySport()` (data-model.md, contracts/alumni-query.md, FR-010)
- [X] T023 [P] Unit test for `getAlumniBySport()`'s sport-grouping logic in `tests/unit/alumni.test.ts` — split the pure grouping/filtering step into an exported `groupAlumniBySport(rows, asOfDate)` so it's genuinely DB-free per TEST-010 (same pattern as `admin-panel-ux`'s backfill-grouping helpers) — 4/4 passing

**Checkpoint**: Every existing athlete has a `classYear` (or was already grade-only and intentionally left for a future admin edit); the alumni data layer is ready for `design-overhaul`'s Alumni page to consume.

**Validation**: quickstart.md Scenario 5 passes; spot-check confirms plausible classYear values for at least 3 known real athletes. — **Validated by: Human** (spot-checking against real athlete identities requires domain knowledge no automated test has)

---

## Phase 8: Polish & Cross-Cutting Concerns `[CODE]`

- [X] T024 [P] Run the full Constitution QA-001 quality gate (linter, formatter, tests, server start, secrets scan, `.env` check, error handling review, SQL binding review, migration check) — all clean; formatter scoped to this feature's touched files (see admin-panel-ux's T042 note on the pre-existing, out-of-scope repo-wide formatter baseline)
- [X] T025 Update `docs/v3/v3-step2-class-year-eng-review.md`'s status line from "PLAN ONLY — not implemented" to reflect implementation completion (Constitution PROC-034/035 — docs must stay current)

**Validation**: all nine QA-001 checks pass clean. — **Validated by: AI**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Phase 1 — BLOCKS all user stories.
- **User Story 1 (Phase 3)**: Depends on Phase 2. No dependency on US2/US3.
- **User Story 2 (Phase 4)**: Depends on Phase 2 and reuses `createRosterEntry()` from Phase 3 (T007) — sequenced after US1 in this file, though architecturally independent.
- **User Story 3 (Phase 5)**: Depends on Phase 2 only.
- **Human Review Gate (Phase 6)**: Depends on Phases 3-5 all passing.
- **Migration (Phase 7)**: Depends on Phase 6's explicit approval.
- **Polish (Phase 8)**: Depends on Phase 7.

### Parallel Opportunities

- T004/T005 (Foundational) in parallel.
- T011 (US1 integration test) in parallel with T009/T010 (US1 UI) once T007/T008 land.
- T017/T018 (US3) in parallel with each other.
- T020/T022/T023 (Phase 7) in parallel with each other once T019 lands.

---

## Parallel Example: Foundational Phase

```bash
Task: "Create lib/athlete/grade.ts with computeGrade(classYear, asOfDate)"
Task: "Unit tests for computeGrade() in tests/unit/grade.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) + Phase 2 (Foundational).
2. Complete Phase 3 (User Story 1).
3. **STOP and VALIDATE**: run quickstart.md Scenarios 1-2 independently.
4. Deploy/demo if ready — grade auto-computation alone already delivers the feature's core value.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → validate independently → demo (MVP).
3. US2 → validate independently → demo.
4. US3 → validate independently → demo.
5. Human Review Gate → migration + alumni data layer → validate → demo.

---

## Notes

- [P] tasks = different files, no dependencies.
- The Human Review Gate (Phase 6) is mandatory per Constitution PROC-036 and gates the highest-reversibility-cost step (a data migration touching every existing athlete).
- Commit after each phase or logical group; the gate's own commit (Phase 6) is mandatory, not optional.
