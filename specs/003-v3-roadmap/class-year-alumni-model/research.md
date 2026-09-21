# Phase 0 Research: Class/Graduation-Year & Alumni Model

## 1. Grade computation: live at read time vs. a scheduled job

**Decision**: Compute grade live, in application code, from `classYear` and the current date whenever it's read. No cron job, no stored/cached grade snapshot.

**Rationale**: A scheduled job (the pattern this codebase already uses for scraper sync, `app/api/cron/sync-schedule/route.ts`) would introduce a window where a stored grade is stale between runs, and a second thing that can fail silently. A pure function has no staleness window by construction and needs no new infrastructure (no new cron route, no new `vercel.json` entry). Already decided in the source `/plan-eng-review` (Issue 1A) and reconfirmed here against the current codebase — no cron precedent exists for anything this low-volume (a per-athlete display computation, not an external sync).

**Alternatives considered**: A nightly cron that recomputes and stores `grade` for every athlete — rejected as unnecessary complexity for a value that's cheap to compute on every read (a subtraction and a date comparison).

## 2. Dedup query rekey

**Decision**: `lib/db/roster-admin.ts`'s `searchAthlete(name, grade)` becomes `searchAthlete(name, classYear)`, matching on `(name, classYear)` instead of `(name, grade)`.

**Rationale**: Verified against the live function (`roster-admin.ts:213` in the source eng review's line numbers, now the `searchAthlete` function) — it does an exact match on `athlete.grade`, which drifts every year. Two different real students who happen to share a name and are momentarily in the same grade produce a false match today. `classYear` never drifts, so it's the correct stable key. The function's 2+-matches-treated-as-zero behavior (per its existing doc comment) is unchanged — only the match column changes.

**Alternatives considered**: Keeping `grade` as the match key and accepting the drift — rejected; this is a real, already-identified correctness gap, and rekeying is a small, contained change (one `WHERE` clause) now that `classYear` exists.

## 3. Migration inference basis

**Decision**: The one-time backfill script infers each existing athlete's `classYear` by assuming their currently-stored `grade` value reflects the 2025-26 school year, then back-calculates `classYear = currentYear(2026) + (12 - grade) + 1` adjusted for the August 1 rollover already having passed for 2026 (i.e., treat "now" as within the 2025-26 school year for this one-time calculation).

**Rationale**: Decided via `/speckit-clarify` (2026-09-21) — the project has no other reliable source for when a given `grade` value was actually recorded (it could have been entered at any point since the athlete's roster entry was created), so a fixed assumption is required to make the migration possible at all. This is documented as a known, accepted limitation in `spec.md`'s Assumptions: any athlete record whose stored `grade` predates 2025-26 gets an incorrectly inferred `classYear` from this one-time script.

**Alternatives considered**: Leaving pre-existing athletes without a `classYear` indefinitely (deferred migration) — rejected via `/speckit-clarify`; the spec's own Success Criteria (SC-001, "no manual upkeep for *any* athlete") only fully holds once existing athletes are migrated too.

## 4. `@google/genai` / other new dependencies

**Decision**: None. This feature needs no new package — confirmed by scanning `package.json`; `classYear` is a plain integer column, `computeGrade()` is a pure function using only `Date`.

## 5. Schema change mechanism

**Decision**: `npm run db:push` (drizzle-kit push, schema-diff-based) — the same mechanism 001/002 already used. Confirmed: `schema/migrations/` contains no generated migration files; `schema/index.ts`'s own comment explains this project diffs the schema graph directly rather than applying versioned migration files.

**Rationale**: Consistency with the established project convention; introducing a different migration mechanism for one column would be an unjustified process change.
