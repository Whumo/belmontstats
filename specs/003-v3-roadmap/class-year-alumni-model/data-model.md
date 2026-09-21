# Phase 1 Data Model: Class/Graduation-Year & Alumni Model

## Athlete (`schema/athlete.ts`) — MODIFIED

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid`, PK | Unchanged. |
| `firstName` | `text` | Unchanged. |
| `lastName` | `text` | Unchanged. |
| `grade` | `integer`, nullable | Unchanged column, but its meaning narrows: once `classYear` is set for an athlete, `grade` is no longer read for display (FR-003) — display always goes through `computeGrade()`. The raw column is kept only as the fallback for not-yet-migrated athletes (FR-005) and is never written to again once `classYear` exists for that athlete. |
| `classYear` | `integer`, nullable | **NEW.** The athlete's graduation year. Valid range: `currentYear - 60` to `currentYear + 10` (FR-006, resolved in `/speckit-clarify`). Nullable to support athletes not yet migrated. |

**Validation**: `validateClassYear(classYear: number)` in `lib/db/roster-admin.ts`, mirroring the existing `validateGrade()` pattern exactly — throws a new `InvalidClassYearError` (added to `lib/errors/index.ts`, same `AppError` family, `httpStatus: 400`) for values outside the resolved range.

**Derived value (not stored)**: grade-or-alumni status. Computed by `lib/athlete/grade.ts`'s `computeGrade()`:

```ts
type GradeOrAlumni = { kind: "grade"; value: 9 | 10 | 11 | 12 } | { kind: "alumni" };

function computeGrade(classYear: number | null, asOfDate: Date): GradeOrAlumni | null
```

- Returns `null` if `classYear` is `null` (caller falls back to the stored `grade` column, FR-005).
- Rollover boundary: August 1 (FR-008, resolved in `/speckit-clarify`). Before August 1 of a school year, the "current" school year is `asOfDate.getFullYear() - 1`–`asOfDate.getFullYear()`; on/after August 1, it's `asOfDate.getFullYear()`–`asOfDate.getFullYear() + 1`.
- `grade = 12 - (classYear - currentSchoolYearEndYear)`, clamped: if the computed grade is `≤ 0` (i.e., `classYear` has passed), returns `{ kind: "alumni" }` instead of an invalid grade (FR-004). If the computed grade is `> 12` (an incoming-freshman `classYear` further out than next fall), the caller's existing display logic is unaffected — the value is out of `9..12` but not treated as an error at this layer; validated bounds (FR-006) already constrain how far out `classYear` can be entered.

## RosterEntry (`schema/roster-entry.ts`) — UNCHANGED

No schema change. `classYear` lives on `Athlete`, not `RosterEntry` — matches the existing precedent that name/grade "live on the shared `Athlete` row" (apply to every team that athlete is on), per `roster-admin.ts`'s existing doc comment, while `jerseyNumber` (per-team) stays on `RosterEntry`. `classYear` is a person-level attribute (one graduation year per person), so it follows `grade`'s placement, not `jerseyNumber`'s.

## PendingResult / Pending Athlete Group (`schema/pending-result.ts`) — UNCHANGED (consumer modified)

No schema change. `resolvePendingAthlete()` (`lib/db/backfill-review.ts`) gains a `classYear` field on its `ResolvePendingInput` alongside the existing `grade` field, passed through to `createRosterEntry()` unchanged in shape.

## Migrations

One schema change (`npm run db:push`, see `research.md` #5):

1. **Add `athlete.class_year`** — nullable integer, no default. Additive; existing rows are valid immediately (`classYear = null`, falls back to stored `grade`).

One one-time data migration (`scripts/backfill-class-year.ts`, run manually, not a schema migration):

2. **Backfill `classYear` for existing athletes** — for every `Athlete` row with `grade IS NOT NULL AND class_year IS NULL`, compute and set `classYear` under the 2025-26 assumption (`research.md` #3). Athletes with `grade IS NULL` are left untouched (nothing to infer from).

## New query: alumni history (consumed by `design-overhaul`, not built there)

```ts
// lib/db/alumni.ts
export interface AlumnusHistory {
  athleteId: string;
  firstName: string;
  lastName: string;
  classYear: number;
  teams: { sport: SportName; gender: Gender; seasonLabel: string }[];
}

export async function getAlumniBySport(): Promise<Map<SportName, AlumnusHistory[]>>
```

Joins `athlete` → `rosterEntry` → `team` → `season`, filters to athletes where `computeGrade(classYear, today)` returns `{ kind: "alumni" }`, groups by sport. Computed in application code per Constitution-review precedent (source eng review Issue 4: don't reimplement the rollover rule as a second copy in SQL) — fetches candidate rows, filters/groups in TypeScript. At this school's scale (a few hundred athletes), no indexing/caching concern.
