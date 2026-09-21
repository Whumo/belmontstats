# Quickstart: Validating the Class/Graduation-Year & Alumni Model

## Prerequisites

- Local dev environment running (`npm run dev`), pointed at a dev/test Postgres instance with `.env` configured (`ADMIN_SECRET`, `DATABASE_URL`).
- `athlete.class_year` column present (`npm run db:push` after `schema/athlete.ts` is modified per `data-model.md`).
- Logged into `/admin/login` with the configured `ADMIN_SECRET`.

## Scenario 1 — Grade computes automatically from class year (User Story 1)

1. Go to `/admin/rosters`, open any team, add a new roster entry.
2. Enter a graduation year (e.g., 3 years from now).
3. **Expected**: the form shows a computed grade preview immediately (e.g., grade 9, if 3 years out and before August 1).
4. Save. Reload the roster page.
5. **Expected**: the grade field is shown as a read-only computed value, not an editable input.

**Unit-level equivalent**: `lib/athlete/grade.test.ts` — call `computeGrade(classYear, asOfDate)` directly for a date just before and just after August 1 of the rollover year; confirm the grade increments exactly at the boundary (Edge Case: "What happens exactly on August 1 itself?").

## Scenario 2 — Graduated athlete shows as alumnus (User Story 1, Acceptance Scenario 4)

1. Add a roster entry with a graduation year in the past (e.g., last year).
2. **Expected**: the athlete is shown as an alumnus, not an out-of-range/negative grade.

## Scenario 3 — Backfill review captures class year (User Story 2)

1. Go to `/admin/backfill-review`.
2. Resolve a pending athlete group with the "create" action.
3. **Expected**: the resolution form includes a graduation-year input alongside grade; the resulting athlete record has `classYear` set.

## Scenario 4 — Dedup matches on class year, not drifting grade (User Story 3)

1. Create two athletes with the same name, same current grade, but different graduation years (e.g., one held back a year).
2. Attempt to add a roster entry that would match the first athlete's name/grade.
3. **Expected**: the system does not incorrectly treat this as the same athlete as the second one — `searchAthlete()` matches on `(name, classYear)`.

## Scenario 5 — Migration backfills existing athletes

1. Run `npx tsx --env-file=.env scripts/backfill-class-year.ts` against a dev database seeded with pre-existing `grade`-only athletes.
2. **Expected**: every athlete with a non-null `grade` and null `classYear` now has a `classYear` inferred under the 2025-26 assumption (`research.md` #3); spot-check against a known real athlete's expected graduation year.

## Validation commands

```bash
npm run typecheck
npm run test          # unit + integration, including grade.test.ts's 5 branches
npm run test:e2e       # includes the admin roster-entry classYear journey
```
