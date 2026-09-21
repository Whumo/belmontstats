# Tasks: Admin Panel UX Improvements

**Input**: Design documents from `specs/003-v3-roadmap/admin-panel-ux/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md (all present)

**Tests**: Included per Constitution TEST-002/003 for new service-layer functions and new routes.

**Organization**: Tasks grouped by user story (spec.md priorities P1/P1/P2/P2/P3). Each phase labeled `[CODE]` or `[HUMAN]` per Constitution PROC-027.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup `[CODE]`

**Purpose**: Schema groundwork shared by the PIN and audit-trail work.

- [ ] T001 Add `"pin_revoke"` to the `contribution_action` enum in `schema/contribution-record.ts` (data-model.md, research.md #1)
- [ ] T002 Run `npm run db:push` to apply the enum change to the dev database

**Validation**: `npm run typecheck` passes; the enum accepts `"pin_revoke"`. — **Validated by: AI**

---

## Phase 2: Foundational (Blocking Prerequisites) `[CODE]`

**Purpose**: Shared types and the dedup-key reuse every downstream story needs.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T003 Extend `AdminGameRow` in `lib/db/admin-games.ts` with `homeAway` and `pinStatus` fields (data-model.md)
- [ ] T004 Confirm `gameAlreadyExists()` (`lib/scraper/maxpreps-backfill.ts`) is exported and importable from `lib/db/admin-games.ts` (research.md #4) — export it if not already

**Checkpoint**: Foundation ready — user story implementation can now begin.

**Validation**: `npm run typecheck` passes. — **Validated by: AI**

---

## Phase 3: User Story 1 - Edit a game's details without leaving the games list (Priority: P1) 🎯 MVP `[CODE]`

**Goal**: An admin opens an edit panel from the games list, updates opponent/date/home-away, and saves in place.

**Independent Test**: Edit an existing game's opponent, save, confirm the list updates immediately without navigation (quickstart.md Scenario 1).

### Implementation for User Story 1

- [ ] T005 [US1] Add `editGame()` to `lib/db/admin-games.ts` — one transaction, updates changed fields, writes a `contributionRecord` (`action: "edit"`) (contracts/game-edit-and-pin.md)
- [ ] T006 [US1] Create `app/api/admin/games/[gameId]/route.ts` with a `PATCH` handler — thin, calls `editGame()` (contracts/game-edit-and-pin.md)
- [ ] T007 [P] [US1] Integration test for the `PATCH` route (success, validation error, 404) in `tests/integration/admin-games-edit.test.ts`
- [ ] T008 [US1] Create `app/admin/(protected)/games/game-edit-panel.tsx` — native `<dialog>` (same precedent as `EditGameButton`/`AdminNav`), opponent/date/home-away fields, inline validation errors, saving/pending state
- [ ] T009 [US1] Modify `app/admin/(protected)/games/page.tsx` — add an edit button per row opening `game-edit-panel.tsx`; list updates via `router.refresh()` or a client-side row patch on save
- [ ] T010 [P] [US1] E2E test: edit a game's opponent, save, confirm the list reflects it without a full navigation, in `tests/e2e/admin-game-edit.spec.ts`

**Checkpoint**: User Story 1 fully functional and independently testable.

**Validation**: quickstart.md Scenario 1 passes. — **Validated by: AI**

---

## Phase 4: User Story 2 - See and safely manage a game's access PIN (Priority: P1) `[CODE]`

**Goal**: PIN status is visible on the list; Regenerate is the safe primary action; Revoke-without-reissue is confirmation-gated and visually secondary.

**Independent Test**: Confirm PIN status shows on the list; regenerate a PIN and confirm access is preserved; attempt to revoke and confirm the confirmation gate blocks a single accidental click (quickstart.md Scenario 2).

### Implementation for User Story 2

- [ ] T011 [US2] Add `revokePin()` to `lib/db/admin-games.ts` — sets `pinRevoked: true` without replacing `pinHash`, writes a `contributionRecord` with the new `pin_revoke` action (contracts/game-edit-and-pin.md, data-model.md)
- [ ] T012 [US2] Create `app/api/admin/games/[gameId]/revoke/route.ts` with a `POST` handler calling `revokePin()` (contracts/game-edit-and-pin.md)
- [ ] T013 [P] [US2] Integration test for the new revoke route (success, 404) in `tests/integration/admin-games-revoke.test.ts`
- [ ] T014 [US2] Create `app/admin/(protected)/games/pin-status-badge.tsx` — active/revoked badge + the code, shown per row
- [ ] T015 [US2] Modify `app/admin/(protected)/games/page.tsx` to render `pin-status-badge.tsx` per row (T003's `pinStatus` field)
- [ ] T016 [US2] Modify `app/admin/(protected)/games/revoke-pin-button.tsx` — relabel "Regenerate" (safe, primary styling), keep calling the existing `/revoke-pin` endpoint unchanged
- [ ] T017 [US2] Create `app/admin/(protected)/games/revoke-only-button.tsx` — visually secondary, opens a native `<dialog>` confirmation stating the crew will lose access before calling `/revoke` (T012)
- [ ] T018 [US2] Wire both buttons into `game-edit-panel.tsx` (T008), Regenerate as primary, Revoke secondary and confirmation-gated
- [ ] T019 [P] [US2] E2E test: Regenerate issues a new PIN with no confirmation; Revoke requires confirming a stated-consequence dialog before it fires, in `tests/e2e/admin-pin-management.spec.ts`

**Checkpoint**: User Stories 1 and 2 both independently functional — this phase includes the feature's highest-consequence single action (irreversible crew lockout).

**Validation**: quickstart.md Scenario 2 passes; manually attempt to trigger Revoke with a single click and confirm it's impossible without the confirmation dialog. — **Validated by: Human** (safety-critical UX flow — a test asserting the dialog exists isn't the same guarantee as a human confirming it can't be bypassed)

---

## Phase 5: Human Review Gate — Before Revoke and Add-All go live `[HUMAN]`

**Why here** (Constitution PROC-038): Phase 4 introduced a genuinely new, hard-to-reverse capability (PIN revoke with no reissue — can lock the stats crew out with no recovery path). Phase 6's new-game creation is lower-risk but shares this gate since it's the next dependency-ordered step; Phase 8's bulk Add-All (also hard-to-reverse: creates real Athlete + RosterEntry rows in bulk) is deliberately held until after this gate too.

**Verification checklist**:
- [ ] Manually exercise the Revoke confirmation dialog end-to-end (T019) — confirm Cancel truly does nothing and Confirm truly leaves the game with no valid PIN
- [ ] Confirm every mutation added so far (edit, regenerate, revoke) has a corresponding `contribution_record` row after exercising it manually
- [ ] Review `revokePin()` (T011) side-by-side with the existing `revokeAndReissuePin()` to confirm no accidental behavior overlap/regression on the existing Regenerate path
- [ ] Confirm PIN status badge (T014) accurately reflects state immediately after both Regenerate and Revoke

**Commands to run**:
```bash
git diff HEAD~1
npm run typecheck
npm run test
npm run test:e2e -- admin-pin-management.spec.ts admin-game-edit.spec.ts
```

**Blocker conditions**: Revoke reachable without confirmation by any path; any mutation missing its audit record; the existing Regenerate flow behaving differently than before this feature.

**Required before continuing** (Constitution PROC-040):
```bash
git add -A && git commit -m "Phases 1-4: game edit panel, PIN status visibility, safe/dangerous PIN actions"
```

**Claude MUST STOP here and wait for explicit human approval before starting Phase 6.**

---

## Phase 6: User Story 3 - Manually create a game that wasn't captured automatically (Priority: P2) `[CODE]`

**Goal**: An admin creates a new game by hand; duplicates of sync-created games are prevented.

**Independent Test**: Create a game manually, confirm it appears and is usable; attempt a duplicate, confirm it's rejected (quickstart.md Scenario 3).

### Implementation for User Story 3

- [ ] T020 [US3] Add `createGame()` to `lib/db/admin-games.ts` — checks `gameAlreadyExists()` first, then inserts with a freshly generated PIN, writes a `contributionRecord` (`action: "create"`) (contracts/new-game.md)
- [ ] T021 [US3] Create `app/api/admin/games/route.ts` with a `POST` handler calling `createGame()`, returning 409 on duplicate (contracts/new-game.md)
- [ ] T022 [P] [US3] Integration test for the create route (success, duplicate rejection, validation) in `tests/integration/admin-games-create.test.ts`
- [ ] T023 [US3] Create `app/admin/(protected)/games/new-game-button.tsx` — native `<dialog>`, team/opponent/date/home-away fields
- [ ] T024 [US3] Modify `app/admin/(protected)/games/page.tsx` — add the "+ New Game" button
- [ ] T025 [P] [US3] E2E test: create a game manually, confirm it appears; attempt an exact duplicate, confirm rejection, in `tests/e2e/admin-new-game.spec.ts`

**Checkpoint**: User Stories 1-3 independently functional.

**Validation**: quickstart.md Scenario 3 passes. — **Validated by: AI**

---

## Phase 7: User Story 4 - Navigate the admin section and log out clearly (Priority: P2) `[CODE]`

**Goal**: A visible, distinct logout action exists on every admin page; the public "Admin" link only shows with a valid session.

**Independent Test**: Log out from any admin page, confirm redirect to login; confirm the public "Admin" link only appears when logged in (quickstart.md Scenario 4).

### Implementation for User Story 4

- [ ] T026 [US4] Create `app/admin/logout/actions.ts` — a `"use server"` action calling the existing `destroyAdminSession()`, then `redirect("/admin/login")` (contracts/admin-nav-logout.md)
- [ ] T027 [US4] Modify `components/admin-nav.tsx` — add a logout slot (button triggering T026's action), visually distinct (ghost/outline, right-aligned) from the section links
- [ ] T028 [US4] Modify `app/admin/(protected)/layout.tsx` to pass the logout action into `AdminNav`
- [ ] T029 [US4] Create `app/api/admin/session-status/route.ts` with a `GET` handler returning `{ isAdmin: boolean }` via `hasValidAdminSession()` (contracts/admin-nav-logout.md, research.md #3)
- [ ] T030 [US4] Create a small client component (e.g., `app/(public)/admin-link.tsx`) that fetches `/api/admin/session-status` after mount and conditionally renders the "Admin" link
- [ ] T031 [US4] Modify `app/(public)/site-header.tsx` to render the new client component (T030) alongside the existing static nav — `SiteHeader` itself stays a static server component
- [ ] T032 [P] [US4] Integration test for `/api/admin/session-status` (logged in vs. not) in `tests/integration/session-status.test.ts`
- [ ] T033 [P] [US4] E2E test: logout redirects and ends the session; the public Admin link only shows when logged in, in `tests/e2e/admin-logout.spec.ts`
- [ ] T034 [P] [US4] Verify (via `next build` output or route segment config inspection) that the 5 existing public pages remain statically/ISR-rendered, not forced dynamic, after T031 (research.md #3's regression concern)

**Checkpoint**: User Stories 1-4 independently functional.

**Validation**: quickstart.md Scenario 4 passes; T034 confirms no ISR regression. — **Validated by: AI (tests) + Human (confirm no unexpected `force-dynamic` conversion in build output)**

---

## Phase 8: User Story 5 - Bulk-approve confident historical athlete matches (Priority: P3) `[CODE]`

**Goal**: Pending backfill athletes split into "Looks Fine"/"Needs Review"; "Add All" commits the confident group with per-row outcome reporting.

**Independent Test**: A batch with one clean, high-confidence match and one ambiguous one — confirm correct grouping and grade inference; run "Add All" and confirm no silently-guessed grade (quickstart.md Scenario 5).

### Implementation for User Story 5

- [ ] T035 [US5] Modify `listPendingAthletes()` in `lib/db/backfill-review.ts` — add `confidence`/`inferredGrade` grouping: event-consistency check + current-roster name match + backward grade inference (contracts/backfill-add-all.md, research.md #5)
- [ ] T036 [P] [US5] Unit tests for the grouping/inference logic in `tests/unit/backfill-grouping.test.ts` — matched-with-consistent-events, matched-with-inconsistent-events, unmatched
- [ ] T037 [US5] Add `addAllLooksFine(teamId, ipAddress)` to `lib/db/backfill-review.ts` — per-group `resolvePendingAthlete()` calls, isolated try/catch per group, `AddAllResult[]` outcome shape (contracts/backfill-add-all.md, data-model.md)
- [ ] T038 [US5] Create `app/api/admin/backfill-review/add-all/route.ts` with a `POST` handler calling `addAllLooksFine()` (contracts/backfill-add-all.md)
- [ ] T039 [P] [US5] Integration test: partial failure (one group fails, others succeed) reports correctly, in `tests/integration/backfill-add-all.test.ts`
- [ ] T040 [US5] Modify `app/admin/(protected)/backfill-review/backfill-review-list.tsx` — split into "Looks Fine"/"Needs Review" sections, inferred grade shown plainly, "Add All" button with a one-time confirmation prompt and a pending/in-flight state, per-group outcome display after commit
- [ ] T041 [P] [US5] E2E test: Add All requires confirmation, shows a pending state, and reports per-group outcomes including at least one failure case, in `tests/e2e/admin-backfill-add-all.spec.ts`

**Checkpoint**: All 5 user stories independently functional.

**Validation**: quickstart.md Scenario 5 passes; confirm via manual review that no test athlete was ever added with a silently-defaulted grade. — **Validated by: Human** (the "never silently guessed" guarantee is exactly the critical finding the source design review's outside-voice pass caught — worth a human's direct confirmation, not just a passing test)

---

## Phase 9: Polish & Cross-Cutting Concerns `[CODE]`

- [ ] T042 [P] Run the full Constitution QA-001 quality gate
- [ ] T043 Update `docs/v3/v3-step5-admin-panel-ux-plan.md`'s status to reflect implementation completion

**Validation**: all nine QA-001 checks pass clean. — **Validated by: AI**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)**: BLOCKS all user stories.
- **US1 (Phase 3)**: Depends on Phase 2.
- **US2 (Phase 4)**: Depends on Phase 2; shares `games/page.tsx` and `game-edit-panel.tsx` with US1, sequenced right after it (both P1).
- **Human Review Gate (Phase 5)**: Depends on Phases 3-4.
- **US3 (Phase 6)**: Depends on Phase 5's approval.
- **US4 (Phase 7)**: Depends on Phase 5's approval; independent of US3.
- **US5 (Phase 8)**: Depends on Phase 5's approval; independent of US3/US4, but shares the "hard-to-reverse bulk mutation" risk class the gate exists for.
- **Polish (Phase 9)**: Depends on Phases 6-8.

### Parallel Opportunities

- T007 (US1 integration test) in parallel with T008 (edit panel UI) once T005/T006 land.
- T013 (US2 integration test) in parallel with T014-T017 once T011/T012 land.
- Phase 6 (US3) and Phase 7 (US4) can be built in parallel by different contributors once Phase 5 is approved — fully independent files.
- T029/T030/T031 (US4's session-status trio) sequenced, but T032/T033/T034 (tests) in parallel with each other.

---

## Parallel Example: After the Human Review Gate

```bash
# Developer A:
Task: "Add createGame() to lib/db/admin-games.ts"
Task: "Create app/api/admin/games/route.ts"

# Developer B (parallel, different files):
Task: "Create app/admin/logout/actions.ts"
Task: "Modify components/admin-nav.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Setup + Foundational.
2. User Story 1 (game edit panel) — the single most basic missing admin capability.
3. **STOP and VALIDATE** independently before touching PIN safety logic.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → validate → demo.
3. US2 → validate → Human Review Gate → approve (highest-risk step of this feature).
4. US3, US4 → validate independently → demo (parallelizable).
5. US5 → validate → demo.

---

## Notes

- The Human Review Gate (Phase 5) is placed right after the PIN-safety work (Phase 4) — the single most consequence-heavy change in this feature — and before both remaining hard-to-reverse-adjacent stories (new-game creation's duplicate risk, bulk Add-All's mass-creation risk), per PROC-038's "preferably between implementation phases" guidance.
- [P] tasks = different files, no dependencies.
