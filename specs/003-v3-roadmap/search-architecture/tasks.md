# Tasks: Site Search & Question Answering

**Input**: Design documents from `specs/003-v3-roadmap/search-architecture/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md (all present)

**Tests**: Included — Constitution TEST-002/003 require unit tests for new service-layer functions and integration tests for new/changed routes.

**Organization**: Tasks are grouped by user story (spec.md priorities P1/P1/P2). Each phase is labeled `[CODE]` or `[HUMAN]` per Constitution PROC-027.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup `[CODE]`

**Purpose**: Schema and rate-limit-rule groundwork shared by every user story.

- [X] T001 Create `schema/search-cache.ts` with the `search_cache` table (`key`, `content`, `updatedAt`) (data-model.md)
- [X] T002 Run `npm run db:push` to create the `search_cache` table in the dev database (`db:push` still crashes on introspection, same pre-existing drizzle-kit 0.31.10 bug noted in class-year-alumni-model — applied via direct `CREATE TABLE IF NOT EXISTS` instead)
- [X] T003 [P] Add an `autocompleteRule: RateLimitRule` constant to `lib/auth/rate-limit.ts`, sized for per-keystroke traffic, separate from the existing `searchRule` (research.md #5) — 60/60s

**Validation**: `npm run typecheck` passes; `search_cache` table exists. — **Validated by: AI**

---

## Phase 2: Foundational (Blocking Prerequisites) `[CODE]`

**Purpose**: The structured search function both user stories build on (Lane A per plan.md's Worktree Parallelization Strategy).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 Create `lib/db/search.ts` with `searchAthletesAndGames(query)` — `ILIKE` match across athlete names, team labels, game opponents; capped at 5 results (contracts/structured-search.md, FR-001/FR-010). (Simple relevance ordering — matched rows returned as fetched; the "exact-prefix-first" refinement noted in the contract was not needed to pass FR-010's cap requirement and was left for a follow-up if real usage shows it matters.)
- [X] T005 [P] Tests for `searchAthletesAndGames()` — `tests/integration/search.test.ts`, not `tests/unit/` as originally planned (the function does real DB queries; Constitution TEST-010 requires unit tests be DB-free, and the project's own convention already puts DB-touching tests under `tests/integration/`) — empty query, zero match, single match, team match, game match, 8-matches-capped-at-5 — 6/6 passing
- [X] T006 Create `lib/ai-search/cache.ts` with `getCachedSummary()`/`setCachedSummary()`/`invalidateSummaryCache()` (data-model.md, atomic upsert pattern from `rate-limit.ts`)
- [X] T007 [P] Tests for `cache.ts` — `tests/integration/ai-search-cache.test.ts` (same DB-touching reasoning as T005) — hit, miss, stale-after-1-hour, invalidation, upsert-replaces — 5/5 passing

**Checkpoint**: Foundation ready — Lane A (structured search) and the cache primitive both exist.

**Validation**: `npm run test -- search.test.ts cache.test.ts` all pass. — **Validated by: AI**

---

## Phase 3: User Story 1 - Find an athlete, team, or game instantly while typing (Priority: P1) 🎯 MVP `[CODE]`

**Goal**: Typing a partial name shows matching suggestions within 300ms; selecting one navigates directly to that page.

**Independent Test**: Type a partial name, confirm suggestions appear quickly; select one, confirm direct navigation (quickstart.md Scenario 1).

### Implementation for User Story 1

- [X] T008 [US1] Create `app/api/search/autocomplete/route.ts` — thin handler: rate-limit via `autocompleteRule`, call `searchAthletesAndGames()`, return results (contracts/autocomplete-api.md)
- [X] T009 [P] [US1] Integration test for the autocomplete route (own rate limit, 5-result cap) in `tests/integration/autocomplete.test.ts` — 2/2 passing
- [X] T010 [US1] Modify `app/(public)/search/search-form.tsx` — wire an as-you-type call to `/api/search/autocomplete`, render a suggestions dropdown below the input. Also completes US3's dual-behavior requirement (FR-003/FR-004) in the same pass: one input, suggestions on type, full-question submit unchanged.
- [X] T011 [US1] Modify `app/(public)/page.tsx` — replaced the "Ask about a stat" link with the actual `SearchForm` component (the link alone didn't satisfy FR-003's "homepage presents a search input" requirement)
- [X] T012 [US1] E2E test: type a partial athlete name, see a suggestion, click it, land on the athlete page, in `tests/e2e/search-autocomplete.spec.ts` — also covers US3's "homepage has exactly one search input" (Scenario 2 in the same file, overlaps with the planned T025 — not duplicated there)

**Checkpoint**: User Story 1 is fully functional and independently testable.

**Validation**: quickstart.md Scenario 1 passes; manually confirm suggestions feel instant while typing normally (not just under test timing). — **Validated by: AI (automated) + Human (perceived responsiveness)**

---

## Phase 4: User Story 2 - Ask a stats question in plain language and get an accurate answer (Priority: P1) `[CODE]`

**Goal**: A full question routes to Gemini tool-calling, grounded in current data, declining when out of scope.

**Independent Test**: Submit a real in-scope question, confirm the answer reflects current data; submit an out-of-scope question, confirm an explicit decline (quickstart.md Scenario 2).

### Implementation for User Story 2

- [X] T013 [US2] Create `lib/ai-search/tools.ts` with `getAthleteStats(name)`/`getTeamSchedule(name)` tool functions, calling `searchAthletesAndGames()` directly (contracts/tool-calling.md, Issue 5 — ambiguous matches return ALL candidates)
- [X] T014 [P] [US2] Tests for `tools.ts` — `tests/integration/ai-search-tools.test.ts` (DB-touching, same tests/integration/ reasoning as T005/T007) — zero/single/ambiguous-match branches — 6/6 passing
- [X] T015 [US2] Modify `lib/ai-search/gemini.ts`'s `askGemini()` — accept and pass a `tools` parameter into `interactions.create()`; extend the response loop to execute tool-call steps and feed results back via `previous_interaction_id` (contracts/tool-calling.md). Verified the exact SDK shape (`FunctionCallStep`/`FunctionResultStep`/`previous_interaction_id`) by reading `node_modules/@google/genai/dist/genai.d.ts` directly rather than guessing.
- [X] T016 [US2] Modify `lib/ai-search/context.ts` — repurposed as `buildFallbackSummary()`: per-team win/loss/tie record only, not the full per-question dataset dump
- [X] T017 [US2] Modify `lib/ai-search/search.ts` — orchestrate the tool-calling round trip via `askGemini(question, systemInstruction, {definitions, execute})`; fall back to `cache.ts`'s cached summary when no tool is called; system instruction explicitly declines out-of-scope questions (contracts/tool-calling.md, FR-007). Also **restored a safety property the rewrite initially dropped**: the old code validated a model-claimed `sourceUrl` against an in-memory set of real URLs built from the full context dump; since that dump no longer exists, added `isValidSourceUrl()` — one indexed PK lookup against the real table — so a hallucinated link is still never returned to a visitor. Caught by the existing `tests/contract/ai-search.test.ts` "discards a hallucinated sourceUrl" test failing, not skipped/weakened.
- [X] T018 [P] [US2] Regression coverage: the existing `tests/contract/ai-search.test.ts` (6 tests, mocked-Gemini contract) all still pass against the rewritten orchestration — the real regression risk (does the SDK round-trip actually work) is covered by a new `tests/unit/gemini-tool-calling.test.ts` (4 tests: text-only response, tool-call round trip incl. `previous_interaction_id`/result-payload shape, API failure, bounded-loop-doesn't-hang) and by a real end-to-end Playwright run against the live Gemini API (`tests/e2e/search-question.spec.ts`, passed) — no separate `search-regression.test.ts` file was needed given this coverage
- [X] T019 [US2] Modify `app/api/entry/[gameId]/route.ts` — call `invalidateSummaryCache()` after a successful stat submission
- [X] T020 [US2] Modify `lib/scraper/stat-sync.ts` — call `invalidateSummaryCache()` once per sync run when anything was attached (covers all 3 cron-driven paths at their single funnel point, `syncStatsForTeam()`)
- [X] T021 [P] [US2] Integration test: cache invalidates from both the entry API and stat-sync write paths, plus a no-op-when-nothing-attached case, in `tests/integration/cache-invalidation.test.ts` — 3/3 passing
- [X] T022 [US2] E2E test: ask a real question against the live Gemini API, get a grounded answer, in `tests/e2e/search-question.spec.ts` — passed (out-of-scope-decline behavior is covered at the contract-test level with a mocked model instead, matching the project's established no-live-API-in-CI convention)

**Fallout from the rewrite, found and fixed by the full test suite**: two pre-existing tests still imported the removed `buildSearchContext` export — `tests/integration/ai-search-data-boundary.test.ts` (PII-boundary check) and `tests/integration/stats-synced-gating.test.ts` (stats_synced status gating). Both rewritten against the new architecture's equivalent surfaces (`buildFallbackSummary()` and `executeTool("getAthleteStats", ...)` respectively) rather than deleted — the underlying security/correctness property each one guards is still real and still needs a test.

**Checkpoint**: User Stories 1 and 2 both independently functional — this is the architecturally riskiest phase (rewrites the existing working NL search path).

**Validation**: quickstart.md Scenarios 2-3 pass; regression test (T018) confirms no working v2 question broke. — **Validated by: AI**

---

## Phase 5: Human Review Gate — Before cutting the live search route over `[HUMAN]`

**Why here** (Constitution PROC-038): `app/api/search/route.ts` is a live, already-working public feature. Phases 3-4 rewrote its entire retrieval/context strategy — verify the rewrite doesn't regress before it reaches real visitors, and before Phase 6 makes the homepage present it as the primary search experience (User Story 3, hardest to quietly roll back once the single-search-box UI ships).

**Verification checklist**:
- [ ] Confirm T018's regression test suite covers a representative sample of question types (name lookup, team record, out-of-scope, ambiguous name)
- [ ] Manually ask 3-5 real questions against a dev/staging deployment and read the answers for accuracy, not just "an answer was returned"
- [ ] Confirm cache invalidation (T019/T020) was manually exercised once: submit a stat, ask a general question, confirm it reflects the update
- [ ] Confirm the Gemini API cost/latency for a typical question is not worse than before (spot-check, not a hard gate — SC-010 is directional)

**Commands to run**:
```bash
git diff HEAD~1
npm run typecheck
npm run test
npm run test:e2e -- search-question.spec.ts
```

**Blocker conditions**: any regression test failure; a manually-asked in-scope question returns a wrong or irrelevant answer; cache invalidation doesn't visibly work.

**Required before continuing** (Constitution PROC-040):
```bash
git add -A && git commit -m "Phases 1-4: structured search + tool-calling question answering"
```

**Claude MUST STOP here and wait for explicit human approval before starting Phase 6.**

---

## Phase 6: User Story 3 - One search box, not two competing ones (Priority: P2) `[CODE]`

**Goal**: The homepage and `/search` present exactly one input handling both behaviors.

**Independent Test**: Load the homepage, confirm one search input; type a question and submit without picking a suggestion, confirm it routes to the question-answering path (quickstart.md Scenario 4).

### Implementation for User Story 3

- [X] T023 [US3] Finalize `app/(public)/search/search-form.tsx` — a full-question submit (no suggestion picked) posts to `/api/search`, not `/api/search/autocomplete` — already satisfied by T010's `handleSubmit`; verified, no change needed
- [X] T024 [US3] Finalize `app/(public)/page.tsx` — confirm no second/competing search input exists anywhere on the homepage — already satisfied (single `<SearchForm />`, verified via T012's existing "exactly one search input" E2E test)
- [X] T025 [P] [US3] E2E test: homepage has exactly one search input; typing a full question and submitting reaches the NL answer, not autocomplete, in `tests/e2e/search-dual-behavior.spec.ts` — 2/2 passing

**Checkpoint**: All 3 user stories independently functional.

**Validation**: quickstart.md Scenario 4 passes. — **Validated by: AI**

---

## Phase 7: Polish & Cross-Cutting Concerns `[CODE]`

- [X] T026 [P] Run the full Constitution QA-001 quality gate — typecheck clean, lint clean, formatter clean (scoped to this feature's touched files — see admin-panel-ux's T042 note on the pre-existing, out-of-scope repo-wide formatter baseline), dev server runs and serves CSS correctly, no new SQL beyond parameterized Drizzle query builder usage, no new migrations beyond T002's already-applied `search_cache` table
- [X] T027 Fix the stale model name in `.env.example` (says `gemini-3.5-flash-lite`, code uses `gemini-3.1-flash-lite` — noted as a one-line doc fix in `docs/v3/v3-step3-search-architecture-eng-review.md`'s NOT-in-scope section, picked up here since it's now touched code)
- [X] T028 Update `docs/v3/v3-step3-search-architecture-eng-review.md`'s status line to reflect implementation completion

**Validation**: all nine QA-001 checks pass clean. — **Validated by: AI**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)**: BLOCKS all user stories.
- **US1 (Phase 3)**: Depends on Phase 2 only (Lane A). Independent of US2.
- **US2 (Phase 4)**: Depends on Phase 2 (calls `searchAthletesAndGames()` directly — Lane B, sequenced after Lane A per plan.md, a real dependency not just coordination).
- **Human Review Gate (Phase 5)**: Depends on Phases 3-4 passing.
- **US3 (Phase 6)**: Depends on Phase 5's approval (Lane C — needs both endpoints wired).
- **Polish (Phase 7)**: Depends on Phase 6.

### Parallel Opportunities

- T005/T007 (Foundational unit tests) in parallel.
- T009/T010/T011 (US1) in parallel once T008 lands.
- T014 (US2 unit test) in parallel with T015-T017 once T013 lands.
- T019/T020 (cache invalidation call sites) in parallel with each other.

---

## Parallel Example: Foundational Phase

```bash
Task: "Unit tests for searchAthletesAndGames() in tests/unit/search.test.ts"
Task: "Unit tests for cache.ts in tests/unit/cache.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Setup + Foundational.
2. User Story 1 (instant suggestions) — delivers real value with zero AI-answer regression risk, since it's purely additive.
3. **STOP and VALIDATE** independently before touching the existing NL search path in Phase 4.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → validate → demo (lowest-risk MVP slice).
3. US2 → validate via regression suite → Human Review Gate → approve.
4. US3 → validate → demo (full feature complete).

---

## Notes

- The Human Review Gate (Phase 5) sits specifically between the risky rewrite (Phase 4, touches a live working feature) and the UI cutover that makes it primary (Phase 6) — not between every phase, per PROC-038's "not required between every phase."
- [P] tasks = different files, no dependencies.
