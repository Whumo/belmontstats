---
description: "Task list for Varsity Sports Hub (v1)"
---

# Tasks: Varsity Sports Hub (v1)

**Input**: Design documents from `specs/001-varsity-sports-hub/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md — all present.

**Tests**: Included and REQUIRED — constitution TEST-001–TEST-009 mandate unit tests for business logic and integration tests for every route/endpoint; this is not optional here even though the generic Spec Kit default treats tests as optional.

**Phase labeling**: Per constitution PROC-027, every phase is labeled `[CODE]` (AI work) or `[HUMAN]` (human-only work) — never mixed within one phase.

**Organization**: Tasks are grouped by user story (from spec.md) to enable independent implementation and testing of each story, per Spec Kit convention.

## Format: `[ID] [P?] [Story?] [CODE|HUMAN] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6); omitted for Setup/Foundational/Polish phases
- **[CODE]/[HUMAN]**: Required on every task per constitution PROC-027

---

## Phase 1: Setup — Project Scaffolding [CODE]

**Purpose**: Initialize the Next.js project and tooling. No real credentials needed yet.

- [x] T001 [CODE] Initialize Next.js 15 App Router project with TypeScript at repo root (`package.json`, `tsconfig.json`, `app/` scaffold)
- [x] T002 [P] [CODE] Install and configure Drizzle ORM + drizzle-kit in `lib/db/` and `schema/`
- [x] T003 [P] [CODE] Install and configure Vitest in `vitest.config.ts`
- [x] T004 [P] [CODE] Install and configure Playwright in `playwright.config.ts`
- [x] T005 [P] [CODE] Configure ESLint + Prettier (constitution QA-002, QA-014)
- [x] T006 [CODE] Create `.env.example` listing `DATABASE_URL`, `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ADMIN_SECRET` (also added `CRON_SECRET`, needed by T025's route)

**Validation** (AI): `npm run dev` starts with no errors; `npm run lint` and the formatter check both pass on the scaffold. **Executed and passing** (2026-09-07, after Node.js v24.19.0 was installed mid-session): `npm install` (402 packages; two known dev-dependency vulnerabilities documented in `.specify/memory/security-exceptions.md` per SEC-021), `npm run typecheck`, `npm run lint` (zero warnings), `npm run format` (zero issues), and `npm run dev` (server starts, homepage and `/admin/login` both return 200).

---

## Phase 1.5: Setup — Credentials [HUMAN]

**Purpose**: Obtain real third-party credentials. An AI agent cannot create these accounts.

- [x] T007 [HUMAN] Create a Supabase project (free tier), obtain `DATABASE_URL`, add to local `.env` — done (`aws-0-us-east-2.pooler.supabase.com` transaction pooler connection string, project `bftbowuewefgbrfauyvc`).
- [x] ~~T008 [HUMAN] Create an Upstash Redis database (free tier), obtain REST URL/token, add to local `.env`~~ — **REMOVED 2026-09-07**: founder directed dropping Redis in favor of a Postgres-backed rate limiter (research.md #3 amendment); no Upstash account needed.
- [x] T009 [HUMAN] Obtain a Gemini API key (Google AI Studio), add to local `.env` — done; key provided in chat and written to local `.env` (never committed — confirmed gitignored).
- [x] T010 [HUMAN] Generate a strong `ADMIN_SECRET` value, add to local `.env` (also generate `CRON_SECRET` the same way — needed by T025's cron routes, not in the original list) — done; both generated via `openssl rand -hex 32` and written to local `.env`.

**Validation** (Human): all four credentials (`DATABASE_URL`, `GEMINI_API_KEY`, `ADMIN_SECRET`, `CRON_SECRET`) present in a local, gitignored `.env`; confirmed via `git check-ignore -v .env` and `git status` showing it untracked throughout.

---

## Phase 2: Foundational — Schema, Auth, Rate Limiting, Scraper [CODE]

**Purpose**: Core infrastructure every user story depends on. Blocks all user-story work.

**⚠️ CRITICAL**: No user story work can begin until this phase and Human Review Gate 1 are complete.

- [x] T011 [CODE] Size Belmont's actual track/cross-country event types (sprints, hurdles, relays, distance, field events); document the resulting schema needs in `schema/design-notes.md` (blocking prerequisite identified in eng-review, task T0)
- [x] T012 [CODE] Define `Season` and `Team` tables in `schema/migrations/` per `data-model.md`
- [x] T013 [CODE] Define `Athlete` and `RosterEntry` tables in `schema/migrations/`
- [x] T014 [CODE] Define `Game` table (game_status enum, external_source_id, pin_hash, pin_revoked) in `schema/migrations/`
- [x] T015 [CODE] Define per-sport stat tables (informed by T011) in `schema/migrations/`
- [x] T016 [CODE] Define `ContributionRecord` table (contributor_name, action, resource, ip_address, created_at) in `schema/migrations/`
- [x] T017 [CODE] Run `npx drizzle-kit push` against the Supabase DB from T007; verify migrations apply cleanly — done; applied cleanly against the real Supabase DB, no errors.
- [x] T018 [P] [CODE] Implement shared error classes in `lib/errors/` (InvalidPinError, RateLimitedError, EmptySubmissionError, StatValidationError, TransactionAbortedError, ConnectionError, RecordNotFoundError, RenderError, InvalidAdminSecretError, AISearchUnavailableError)
- [x] T019 [P] [CODE] Implement rate-limiting helper in `lib/auth/rate-limit.ts` — **AMENDED 2026-09-07**: a Postgres-backed fixed-window counter (`schema/rate-limit-bucket.ts`), not Upstash Redis, per founder direction (research.md #3 amendment). Covers admin-login and (future) AI-search limiting; PIN-attempt limiting was dropped entirely at the founder's direction — spec.md FR-007 was formally revised to match (see its Clarifications entry) rather than left unmet.
- [x] T020 [CODE] Implement `config/school.config.ts` with Belmont's name, colors, and v1 sport/team list
- [x] T021 [CODE] Implement admin-secret check + httpOnly session cookie issuance in `lib/auth/admin-session.ts` (research.md #1)
- [x] T022 [CODE] Implement admin auth check (`app/admin/(protected)/layout.tsx` — a route group, so `/admin/login` itself isn't wrapped by its own guard; redirects to `/admin/login` if session invalid)
- [x] T023 [CODE] Implement the external schedule/result scraper in `lib/scraper/` — creates/updates `Game` rows, sets `external_source_id`, generates `pin_hash` per new game, sets `game_status`. **Known gap**: the real MaxPreps HTML/data parsing (`lib/scraper/maxpreps-source.ts`) is stubbed and documented rather than guessed — it needs verifying against Belmont's actual MaxPreps team page markup, which wasn't accessible this session. The sync/upsert/alert logic itself is fully implemented and tested (T028) against a fake source.
- [x] T024 [CODE] Implement scraper failure alerting per FR-015 in `lib/scraper/` (structured ERROR-level log line — no notification service exists in this project's zero-budget scope; intended to be watched via Vercel's own log-alert integrations)
- [x] T025 [CODE] Implement Supabase keep-alive scheduled ping (cron route) per eng-review Finding 1
- [x] T026 [P] [CODE] Unit tests for `lib/errors/` rescue-action mapping in `tests/unit/errors.test.ts`
- [x] T027 [P] [CODE] Tests for `lib/auth/rate-limit.ts` — moved to `tests/integration/rate-limit.test.ts` (was a mocked-Redis unit test; now a real-DB integration test per the Postgres-backed rewrite above)
- [x] T028 [P] [CODE] Integration test for the scraper's game-creation and failure-alert paths in `tests/integration/scraper.test.ts`

**Validation** (AI): `npm test` passes T026–T028; `npx drizzle-kit push` succeeded against the real DB (T017). **Executed and passing** (2026-09-07): all 18 tests pass (`npm test`), including both integration suites running against the live Supabase DB.

---

## 🛑 Human Review Gate 1 — Foundational Schema & Infrastructure

**Why here**: the database schema is expensive to change once real games/rosters exist — this is the last point before user-story code starts writing to it.

**Verification checklist**:

- [x] `npx drizzle-kit push` applied cleanly, no errors
- [x] A manual admin-login attempt and a manual scraper dry-run both succeed against the real credentials — verified via a real browser (Playwright, ad hoc, not a committed test): wrong password shows "Incorrect password," correct password sets the `admin_session` httpOnly cookie and redirects to `/admin/games` (404s only because that page doesn't exist yet — Phase 8). Cron routes verified via curl: `/api/cron/keep-alive` and `/api/cron/sync-schedule` both return 401 without `CRON_SECRET` and 200 with it; the sync route completed cleanly against the live DB (a no-op, since no MaxPreps team URLs are configured yet).
- [x] `npm test` passes for T026–T028 — all 18 tests pass.
- [x] `.env` is not staged (`git status` clean of secrets) — confirmed gitignored throughout.

**Commands run**:

```bash
npx drizzle-kit push   # ✓ applied cleanly
npm test                # ✓ 18/18 passing
git status              # ✓ .env never appears
```

**Blocker**: any migration error, failing test, or a staged `.env` file. **None occurred.**

**Status: PASSED 2026-09-07.** Two known, non-critical, documented vulnerability exceptions exist (`.specify/memory/security-exceptions.md`) — dev-tooling-only, not a blocker per SEC-021/SEC-026.

**Required before human approval**: commit all work up to this point (constitution PROC-040).

**⚠️ Awaiting explicit human approval to proceed to Phase 3** per constitution PROC-039 — all verification passed, but Claude must not continue past this gate without the human saying so.

---

## Phase 3: User Story 1 — Stats Crew Submits a Box Score (Priority: P1) [CODE] 🎯 MVP part 1

**Goal**: crew transcribes paper stats via a PIN-protected form, including later corrections.

**Independent Test**: quickstart.md Scenarios 2–4 (submit, double-submit produces no duplicate, edit).

### Tests for User Story 1

- [x] T029 [P] [US1] [CODE] Contract test for `POST /api/entry/[gameId]` (all validation branches, `contracts/entry-submit.md`) in `tests/contract/entry-submit.test.ts` — note: `contracts/entry-submit.md` no longer lists a rate-limit validation step (removed per the FR-007 amendment, previous commit)
- [x] T030 [P] [US1] [CODE] Integration test: full submit → DB write → game_status transition in `tests/integration/entry-submit.test.ts`
- [x] T031 [P] [US1] [CODE] Integration test: double-submit produces no duplicate rows in `tests/integration/entry-idempotency.test.ts`
- [x] T032 [P] [US1] [CODE] Integration test: edit sets game_status to corrected, appends a second ContributionRecord in `tests/integration/entry-edit.test.ts`
- [x] T033 [P] [US1] [CODE] E2E test: crew opens entry link, submits stats, sees confirmation in `tests/e2e/entry-submit.spec.ts`

### Implementation for User Story 1

- [x] T034 [US1] [CODE] Implement PIN validation in `lib/auth/pin.ts` (depends on T014) — **no rate-limit check** (FR-007 amendment, PIN rate limiting removed per founder direction)
- [x] T035 [US1] [CODE] Implement box-score write service — transaction-wrapped, idempotent upsert — in `lib/db/box-score.ts` (depends on T015, T016, T034). Split across `lib/db/stat-shapes.ts` (per-shape row builders) and `lib/db/stat-validation.ts` (shared field validators) to keep each function small (CX-009) and avoid duplicating the 4 flat-numeric shapes' validation logic (DES-016).
- [x] T036 [US1] [CODE] Implement `POST /api/entry/[gameId]` route handler in `app/api/entry/[gameId]/route.ts` (depends on T035; thin per ARCH-001)
- [x] T037 [US1] [CODE] Implement the entry form UI (per-sport stat fields, contributor-name field, empty-submission client block) in `app/entry/[gameId]/` (`page.tsx` server component + `entry-form.tsx`/`flat-athlete-fields.tsx`/`event-fields.tsx` client components — track/swimming get a repeating add/remove event-row UI since an athlete can compete in multiple events per meet). **AMENDED 2026-09-07** (founder feedback during Gate 2 walkthrough): stat fields were originally always visible, with the access code enforced only at final submission — the crew could see the whole roster and form before proving they held a valid code. Split into two steps: a PIN-only screen first, verified against a new `POST /api/entry/[gameId]/verify-pin` route (`lib/auth/pin.ts`'s existing check, no new business logic — thin per ARCH-001), and only once that passes does the contributor-name/stat-fields screen appear.
- [x] T038 [US1] [CODE] Wire `TransactionAbortedError` retry-once + form-data preservation in `app/entry/[gameId]/entry-form.tsx` (depends on T018) — client retries the whole request once on a 409 before showing the error; the write service (T035) also retries its transaction once internally, matching both the contract's stated client behavior and `docs/v1/v1-ceo-review.md`'s "retry once, then show message" decision.

**Checkpoint**: User Story 1 fully functional and independently testable.

**Validation** (AI): **Executed and passing** (2026-09-07). `npm test` — 38/38 (unit + integration + contract, all against the real Supabase DB). `npx playwright test` — 3/3 E2E, run against a real Chromium browser and the real dev server/DB (verified the happy path, the empty-submission block, and the invalid-PIN rejection). Found and fixed two real bugs surfaced only by testing against a live server: (1) `getClientIp()` used `next/headers`' `headers()`, which throws outside an active Next.js request context — broke when the route handler was exercised directly in a contract test; fixed by reading `request.headers` directly instead (`lib/http/client-ip.ts`'s new `getClientIpFromHeaders`). (2) Vitest ran test files in parallel by default, and every integration test's `beforeEach` reset the one shared real database — files clobbered each other's in-progress data; fixed via `vitest.config.ts`'s `fileParallelism: false` (and the equivalent in `playwright.config.ts`), since there's no per-file isolated test database in this project's setup.

---

## Phase 4: User Story 2 — Fan Browses Schedules and Box Scores (Priority: P1) [CODE] 🎯 MVP part 2

**Goal**: public visitors view schedules/box scores with no login, correct empty/pending/error states.

**Independent Test**: quickstart.md Scenarios 1, 2, 8.

### Tests for User Story 2

- [x] T039 [P] [US2] [CODE] Integration test: team page shows "no games scheduled yet" with zero games in `tests/integration/public-empty-states.test.ts`
- [x] T040 [P] [US2] [CODE] Integration test: box score page distinguishes awaiting_stats / stats_submitted / corrected in `tests/integration/public-box-score-states.test.ts`
- [x] T041 [P] [US2] [CODE] Test: friendly-fallback copy for `app/(public)/error.tsx` — moved to `tests/unit/public-error-boundary.test.ts` (source-text check, not `tests/integration/public-error-handling.test.ts`). Next's error-boundary mechanism can only be genuinely exercised by a real running server throwing a real error; that's quickstart.md Scenario 8, explicitly a manual step in this very gate below. This test guards the fallback's copy (user-safe, no leaked error detail) and its reset wiring without needing a live DB outage.
- [x] T042 [P] [US2] [CODE] E2E test: home → team → schedule → box score navigation in `tests/e2e/public-browse.spec.ts` — writing this test surfaced a real gap: the home page originally linked straight to box scores with no path to a team's page at all. Fixed (`app/(public)/page.tsx` now links both the sport/team name → `/team/[teamId]` and the status → `/box-score/[gameId]`).

### Implementation for User Story 2

- [x] T043 [P] [US2] [CODE] Implement home page (today's games across teams) with ISR in `app/(public)/page.tsx`
- [x] T044 [P] [US2] [CODE] Implement team schedule/roster page with ISR and empty state in `app/(public)/team/[teamId]/page.tsx`
- [x] T045 [US2] [CODE] Implement box-score page with ISR, on-demand revalidation triggered by T035's write path, and the three-state display in `app/(public)/box-score/[gameId]/page.tsx` (depends on T035). The `scheduled → awaiting_stats` date-based transition (data-model.md's state machine) is computed at read time (`lib/game/effective-status.ts`) rather than written by a cron — nothing in tasks.md schedules a job to flip it, and the stored value never needs to change until a real submission happens.
- [x] T046 [US2] [CODE] Implement ConnectionError friendly-page fallback for public routes in `app/(public)/error.tsx` (depends on T018)

**Checkpoint**: User Stories 1 AND 2 both work independently — this is the MVP.

**Validation** (AI): **Executed and passing** (2026-09-07). `npm test` — 48/48. `npx playwright test` — 6/6 E2E (3 entry-submit + 3 public-browse), against a real Chromium browser, the real dev server, and the real Supabase DB. One real bug found and fixed along the way: `revalidatePath` (T045) throws "static generation store missing" when called outside an actual Next.js request/action context — exactly the same class of issue as `getClientIp()` in Phase 3, but `revalidatePath` genuinely cannot be worked around by reading data off the request object (it's a cache-invalidation side effect, not a context read), so `lib/cache/revalidate.ts`'s `safeRevalidatePath` wraps it and no-ops on exactly that error, keeping `lib/db/box-score.ts` directly testable while real production revalidation (verified via the E2E suite, which hits an actual running server) is unaffected.

---

## 🛑 Human Review Gate 2 — MVP Complete (US1 + US2)

**Why here**: this is the actual validated core loop (crew submits → fans view) the entire product's demand hypothesis rests on. Per every prior review session, this is the highest-value point to confirm it's real before investing in more scope.

**Verification checklist**:

- [x] All US1/US2 automated tests pass — re-run 2026-09-07: `npm test` 52/52, `npx playwright test` 6/6 (both against the live Supabase DB and a real Chromium browser).
- [~] Manually walk through quickstart.md Scenarios 1–4 and 8 against a real or seeded game — **partially covered, not fully walked live**: Scenarios 2 (submit) and 3 (double-submit idempotency) are exercised by the passing E2E/integration suite above; Scenario 4 (edit) is covered at the integration level (`tests/integration/entry-edit.test.ts`) but has no browser-level E2E; Scenario 1 (admin creating a Season/Team/roster through a UI) has no UI to walk yet — Phase 8's admin UI only covers games-by-status + PIN revocation, not season/team/roster setup, so this remains DB-seed-only; Scenario 8 (live DB outage) is covered only by a unit test of the fallback copy, not an actual simulated outage.
- [~] A real or sample paper stat sheet was successfully transcribed end-to-end and appears correctly on the public box-score page — **not literally done**: no real Belmont game has been played/transcribed yet this session; the closest evidence is the E2E test's synthetic submission flowing through to the public box-score page.

**Commands run** (2026-09-07):

```bash
npm test              # 52/52 passing
npx playwright test   # 6/6 passing
```

**Note**: the two `[~]` items above are genuinely unfinished — they need either a real game/pilot or a dedicated manual session, not something this run fabricated. The founder explicitly directed proceeding to Phase 5 anyway (2026-09-07), which is taken as the PROC-039 explicit human approval past this gate; the gap is recorded here rather than silently checked off, and should be revisited before Gate 3 / production launch (Phase 9.5).

**Required before human approval**: commit all work up to this point (constitution PROC-040).

---

## Phase 5: User Story 3 — Athlete Season Stat Record (Priority: P2) [CODE]

**Goal**: athlete season rollups aggregating across sports/teams with accurate X-of-Y counts.

**Independent Test**: quickstart.md Scenario 5.

### Tests for User Story 3

- [x] T047 [P] [US3] [CODE] Unit test for the shared stat-aggregation interface (single-sport, multi-sport, partial-season) in `tests/unit/rollup.test.ts`
- [x] T048 [P] [US3] [CODE] Integration test: athlete profile page shows correct X-of-Y count in `tests/integration/athlete-rollup.test.ts`

### Implementation for User Story 3

- [x] T049 [US3] [CODE] Implement the shared stat-aggregation interface (one summary function per sport module) in `lib/rollup/index.ts` (depends on T015) — pure aggregation helpers (`countGamesPlayed`, `sumFlatRows`, `buildAthleteSeasonRollup`) are unit-tested (T047); the DB-querying `getAthleteSeasonRollup` orchestrates one summary function per `StatShape` (flat-numeric totals for invasion/volleyball/diamond/golf, a season log for crossCountry/trackAndField/swimming, a win-loss record for tennis/wrestling) and is integration-tested (T048) against the real Supabase DB.
- [x] T050 [US3] [CODE] Implement athlete profile page using the rollup interface in `app/(public)/athlete/[athleteId]/page.tsx` (depends on T049) — `season-summary.tsx` renders whichever of the three summary shapes applies per team; `/team/[teamId]` already links to this route (added while building T042 in Phase 4), so no other page needed updating.

**Checkpoint**: US1, US2, US3 all independently functional.

**Validation** (AI): **Executed and passing** (2026-09-07). `npm test` — 63/63 (was 52/52 before this phase; +11 for T047's 7 unit cases and T048's 4 integration cases). Also manually verified live: seeded a real multi-sport athlete (soccer + track, one soccer game deliberately left unrecorded) against the real Supabase DB, started the dev server, and fetched `/athlete/[id]` — rendered "2 of 3 games recorded" overall, "1 of 2" for soccer (correctly excluding the unrecorded game) and "1 of 1" for track with both sports' stats correctly attributed to their own section; a nonexistent athlete ID correctly returned 404. Preview data was cleared from the shared DB afterward.

---

## Phase 6: User Story 4 — AI Search (Priority: P2) [CODE]

**Goal**: natural-language Q&A grounded in public data only, with source links and rate limiting.

**Independent Test**: quickstart.md Scenario 6.

### Tests for User Story 4

- [x] T051 [P] [US4] [CODE] Contract test for `POST /api/search` per `contracts/ai-search.md` (grounded answer, out-of-scope question, rate-limit) in `tests/contract/ai-search.test.ts` — mocks only `lib/ai-search/gemini`'s `askGemini` (same DI-via-`vi.mock` pattern as the scraper's fake source), so the test never makes a real Gemini API call.
- [x] T052 [P] [US4] [CODE] Integration test confirming search context never includes `pin_hash`, admin session data, or `ContributionRecord` fields in `tests/integration/ai-search-data-boundary.test.ts`

### Implementation for User Story 4

- [x] T053 [US4] [CODE] Implement Gemini Flash client wrapper in `lib/ai-search/gemini.ts` — **found and fixed a research.md error while implementing this**: research.md #5 named the model `gemini-3.5-flash-lite`, which doesn't exist; the installed `@google/genai@2.21.0` SDK's own typed model list tops out its Flash-Lite lineup at `gemini-3.1-flash-lite`, which is what's actually pinned here (research.md corrected in place, same commit).
- [x] T054 [US4] [CODE] Implement public-data-only context builder in `lib/ai-search/context.ts` (depends on T043–T045, T049 read paths) — built entirely from `getTeamSchedule`/`getBoxScoreStats`/`getAthleteSeasonRollup`'s already-public-projected return shapes, never raw table rows, which is what keeps T052 passing.
- [x] T055 [US4] [CODE] Implement `POST /api/search` route with rate limiting in `app/api/search/route.ts` (depends on T019, T053, T054) — `lib/ai-search/search.ts` sits between the route and the Gemini client: builds the prompt, asks the model for a strict `{answer, sourceUrl}` JSON object, and discards any `sourceUrl` that isn't one of the real URLs just given to it (defends against a hallucinated link, FR-020's "working source link").
- [x] T056 [US4] [CODE] Implement search UI with source-link display in `app/(public)/search/page.tsx`

**Checkpoint**: US1–US4 independently functional.

**Validation** (AI): **Executed and passing** (2026-09-07). `npm test` — 70/70 (was 63/63 before this phase; +7 for T051's 6 contract cases and T052's 1 data-boundary case). `npm run typecheck`, `npm run lint`, and `npm run format` all clean.

---

## Phase 7: User Story 5 — Share a Box Score (Priority: P3) [CODE]

**Goal**: on-demand shareable box-score image, hidden gracefully on failure.

**Independent Test**: manual check of share button + failure fallback.

### Tests for User Story 5

- [x] T057 [P] [US5] [CODE] Unit test for share-card generation success and failure (RenderError) paths in `tests/unit/share-card.test.ts`

### Implementation for User Story 5

- [x] T058 [US5] [CODE] Implement share-card image generator in `lib/share-card/index.ts` (depends on T045 box-score data shape) — built on Next's bundled `next/og` `ImageResponse` (no new dependency). **Written with `React.createElement` instead of JSX**: a `.tsx` version failed under Vitest ("jsx: preserve" in `tsconfig.json`, needed by Next's own SWC build, isn't something Vite's transform will compile) — plain `createElement` calls sidestep the mismatch and work identically under both toolchains, confirmed by both `npm run typecheck` and the unit test passing.
- [x] T059 [US5] [CODE] Wire the share button + RenderError-hides-button behavior into `app/(public)/box-score/[gameId]/page.tsx` (depends on T058, T018) — `share-image/route.ts` (a sibling route under the game's own segment) fetches the same box-score data the page shows and calls `renderShareCard`; `share-card-button.tsx` renders it as an `<img>` whose `onError` hides the whole share section (image + download link) with no error text, matching `RenderError`'s empty `userMessage`.

**Checkpoint**: US1–US5 independently functional.

**Validation** (AI): **Executed and passing** (2026-09-07). `npm test` — 72/72 (was 70/70; +2 for T057's success/failure cases). `npm run typecheck`, `npm run lint` (one `@next/next/no-img-element` warning suppressed inline with justification — `next/image` can't drive the required `onError`-hides-itself behavior for a dynamically-generated, possibly-failing image), and `npm run format` all clean. Manually verified live: seeded a real recorded game, started the dev server, confirmed `/box-score/[id]/share-image` returns a real 1200×630 PNG with the correct sport/opponent/date/stat line rendered, and that the same route 404s for a nonexistent game (which triggers the client's `onError` hide). Preview data was cleared from the shared DB afterward.

---

## Phase 8: User Story 6 — Admin Manages Games and Access (Priority: P3) [CODE]

**Goal**: admin games-by-status view and PIN revocation.

**Independent Test**: quickstart.md Scenario 7.

### Tests for User Story 6

- [x] T060 [P] [US6] [CODE] Contract test for `POST /admin/login` and `POST /api/admin/games/[gameId]/revoke-pin` per `contracts/admin-auth.md` in `tests/contract/admin-auth.test.ts` — `POST /admin/login` is a Server Action, which (like every `next/headers` consumer) only works inside Next's real request-scoped rendering, so it tests `createAdminSession` and `assertNotRateLimited`/`adminLoginRule` directly (the pieces that implement the contract's documented 401/rate-limit behavior) rather than `loginAction` itself; the actual form→cookie→redirect flow was already verified against a real browser in Human Review Gate 1. The revoke-pin route, which receives a real `NextRequest`, is tested directly like every other route handler in this project.
- [x] T061 [P] [US6] [CODE] Integration test: revoked PIN rejects further entry-form submissions in `tests/integration/admin-revoke.test.ts`

### Implementation for User Story 6

- [x] T062 [US6] [CODE] Implement admin games-by-status list page in `app/admin/(protected)/games/page.tsx` (depends on T014, T022) — path corrected from the task's literal `app/admin/games/page.tsx` to match the route-group structure T022 already established (the `(protected)` layout's own comment documents this).
- [x] T063 [US6] [CODE] Implement PIN revoke/reissue route + audit logging in `app/api/admin/games/[gameId]/revoke-pin/route.ts` (depends on T016, T022) — path corrected to match `contracts/admin-auth.md`'s actual documented URL (the task text's literal `[gameId]/route.ts` omits the `/revoke-pin` segment the contract specifies). **Refactored `lib/auth/admin-session.ts` while building this**: extracted a pure `isValidSessionValue()` (usable directly off `NextRequest.cookies`, no `next/headers` request-scope needed) out of `hasValidAdminSession()`, plus an exported `buildSessionCookieValue()` for tests — same reasoning and pattern as `lib/http/client-ip.ts`'s existing `getClientIpFromHeaders()` split.

**Checkpoint**: all 6 user stories independently functional.

**Validation** (AI): **Executed and passing** (2026-09-07). `npm test` — 82/82 (was 72/72; +10 for T060's 6 contract cases and T061's 4 integration cases). `npm run typecheck`, `npm run lint`, and `npm run format` all clean. Manually walked through quickstart.md Scenario 7 against the real dev server and Supabase DB: an unauthenticated request to `/admin/games` redirects to `/admin/login` (307) and an unauthenticated revoke-pin POST returns 401; with a valid session, `/admin/games` correctly grouped a "Not played yet" and a "Stats pending" seeded game by status; revoking the pending game's PIN returned a new 6-digit code, after which the entry form's verify-pin endpoint rejected the old PIN ("This link is invalid or expired") and accepted the new one. Preview data was cleared from the shared DB afterward.

---

## 🛑 Human Review Gate 3 — Pre-Launch (All Stories Complete)

**Why here**: the next step is deploying somewhere real students/families will see it — the last easy point to catch anything before it's public.

**Verification checklist**:

- [~] Full quickstart.md (Scenarios 1–8) walked through end-to-end without deviation — **not done as one continuous pass**. Every scenario has been exercised piecemeal across Phases 3–8 (automated tests plus ad hoc live dev-server checks recorded in each phase's Validation note), and none surfaced a real bug that wasn't fixed at the time. Scenario 1 (admin creating a Season/Team/roster) still has no UI for it — Phase 8's admin UI only covers games-by-status + PIN revocation, not season/team/roster setup, so that step remains DB-seed-only, same gap already flagged at Gate 2.
- [x] `npm test` and `npx playwright test` both fully green — re-run 2026-09-07 after all 6 user stories: `npm test` 82/82, `npx playwright test` 6/6. (One retry was needed: the first Playwright run reused a stale dev-server process orphaned from earlier manual verification in this same session — `Stop-Process` on the `npm run dev` wrapper hadn't killed its child `next dev` process — so it exercised old code. Killing all leftover node processes and re-running gave a clean pass against current code.)
- [x] No secrets found in git history for the four credential values — checked 2026-09-07: `.env` has never been committed (`git log --all --full-history -- .env` returns nothing), `git log --all -p` shows no real credential values anywhere in history (only `.env.example`'s empty placeholder lines), and `.env` is currently untracked and gitignored.
- [ ] Belmont athletic department buy-in conversation (TODOS.md P1 item) has at least been attempted — outside what an AI agent can do; this needs the founder.

**Commands run** (2026-09-07):

```bash
npm test                                    # 82/82 passing
npx playwright test                         # 6/6 passing (after clearing a stale server)
git log --all --full-history -- .env        # empty — never committed
git status                                  # .env untracked, gitignored
```

**Blocker**: any failing test, any secret found in history, or the quickstart walkthrough surfacing a real bug. **None occurred** on the items above, but the `[~]` and unchecked items are genuinely open — see notes.

**Required before human approval**: commit all work up to this point (constitution PROC-040).

**⚠️ Awaiting explicit human approval to proceed to Phase 9 (Polish) and Phase 9.5 (Production Launch)** per constitution PROC-039 — automated verification passed, but the founder still needs to (a) do a real continuous walkthrough (ideally with an actual pilot game, per TODOS.md's suggestion) and (b) have the athletic department conversation before this goes live to real students and families.

---

## Phase 9: Polish & Cross-Cutting Concerns [CODE]

- [ ] T064 [P] [CODE] Add structured logging (LOG-001–005) across `lib/errors/`, `lib/scraper/`, `lib/ai-search/`
- [ ] T065 [P] [CODE] Security review pass: confirm SEC-001 (parameterized queries via Drizzle), SEC-002 (no plaintext secrets), SEC-006 (CSRF on form submissions)
- [ ] T066 [P] [CODE] Deploy configuration for Vercel preview environments (staging) per eng-review T9
- [ ] T067 [CODE] Run full quickstart.md validation against the deployed preview environment

**Validation** (AI confirms T064–T065 via diff review; Human confirms T066–T067 by visiting the live preview URL).

---

## Phase 9.5: Production Launch [HUMAN]

- [ ] T068 [HUMAN] Deploy to the production Vercel environment for Belmont and verify the live site

**Validation** (Human): visits the live production URL and confirms it matches the preview environment's behavior.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1, 1.5)**: No dependencies — can start immediately. 1.5 can run in parallel with 1 (credential creation doesn't block scaffolding).
- **Foundational (Phase 2)**: Depends on Phase 1 + 1.5 completion (needs real DB from T007 for T017). BLOCKS all user stories. Gated by Human Review Gate 1.
- **User Stories (Phase 3–8)**: All depend on Foundational phase + Gate 1. US1 and US2 together form the MVP and are recommended sequentially (US2's box-score page depends on US1's write path — T045 depends on T035). US3–US6 can proceed in any order after the MVP, each independently.
- **Gate 2**: After US1 + US2 (MVP).
- **Gate 3**: After all 6 user stories.
- **Polish (Phase 9, 9.5)**: Depends on Gate 3.

### Parallel Opportunities

- All `[P]` tasks within Phase 1 (T002–T005) can run in parallel.
- Within Phase 2, T018/T019 (errors, rate-limiting) can run in parallel with each other and with T011–T017 (schema) since they touch different files.
- Once Gate 2 passes, US3, US4, US5, and US6 have no cross-dependencies on each other (only on the shared Foundational layer and, for US4, on US2/US3's read paths) — they can be built in parallel worktrees.
- All test tasks marked `[P]` within a story phase can run in parallel with each other.

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Contract test for POST /api/entry/[gameId] in tests/contract/entry-submit.test.ts"
Task: "Integration test: full submit flow in tests/integration/entry-submit.test.ts"
Task: "Integration test: double-submit idempotency in tests/integration/entry-idempotency.test.ts"
Task: "Integration test: edit flow in tests/integration/entry-edit.test.ts"
Task: "E2E test: crew submission journey in tests/e2e/entry-submit.spec.ts"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 Only)

1. Complete Phase 1 + 1.5: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks everything) → Gate 1
3. Complete Phase 3: User Story 1 → Complete Phase 4: User Story 2 → Gate 2
4. **STOP and VALIDATE**: this is the MVP — the actual crew-submits/fans-view loop the whole project's demand hypothesis depends on. Consider a real-world pilot (per TODOS.md) before continuing further scope.

### Incremental Delivery After MVP

5. Add User Story 3 (athlete rollup) → test independently
6. Add User Story 4 (AI search) → test independently
7. Add User Story 5 (share card) → test independently
8. Add User Story 6 (admin tooling) → test independently
9. Gate 3 → Phase 9 Polish → Phase 9.5 Production Launch

### Parallel Team Strategy (if more than one contributor)

Not applicable at this project's current solo-founder scale, but if help is
recruited: after Gate 2, US3/US4/US5/US6 have no mutual dependencies and
could be split across separate git worktrees per the eng-review's
Worktree Parallelization Strategy (`docs/v1/v1-eng-review.md`).

---

## Notes

- `[P]` tasks = different files, no dependencies.
- `[Story]` label maps a task to its user story for traceability.
- `[CODE]`/`[HUMAN]` label is mandatory per constitution PROC-027 — never mixed within one phase.
- Each Human Review Gate concludes with a git commit before requesting approval to continue (constitution PROC-040) — this is not optional.
- Commit after each task or logical group.
- Stop at any checkpoint to validate a story independently.
