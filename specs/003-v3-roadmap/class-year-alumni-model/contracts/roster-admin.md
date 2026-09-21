# Contract: Roster Admin — `classYear` additions

Extends the existing `lib/db/roster-admin.ts` service contract (001/002). Only additive/changed surfaces are documented here.

## `createRosterEntry(input)`

**Input** (`CreateRosterEntryInput`, `roster-admin.ts`) gains:

```ts
classYear?: number | null; // FR-001, FR-006
```

- If provided, validated via `validateClassYear()` before the insert (same guard position as the existing `validateGrade()` call).
- If `reuseAthleteId` is set, `classYear` is ignored for the athlete row (matches existing behavior: reuse doesn't re-validate name/grade either) — updating an existing athlete's `classYear` goes through `editRosterEntry()`.

**Behavior change**: none to the transaction shape. `classYear` is one more column set in the same `insert(athlete)` call already inside the existing `db.transaction`. The existing `contributionRecord` audit insert (action `"create"`) is unchanged — `classYear` isn't separately audited, it's part of the same athlete-creation write.

## `editRosterEntry(input)`

**Input** (`EditRosterEntryInput`) gains:

```ts
classYear?: number; // FR-001
```

**Behavior change**: when `classYear` is set on an athlete (whether newly or previously), `grade` becomes a derived, non-editable value (FR-003). `editRosterEntry()` MUST reject (or silently ignore, per FR-003's "no effect") a `grade` update on an athlete that has `classYear` set — the edit form itself hides the raw grade field once `classYear` is present (Test Review gap in the source eng review), so this is defense-in-depth at the service layer, not the primary UX guard.

## `searchAthlete(name, classYear)` — RENAMED PARAMETER, BEHAVIOR CHANGE

**Before**: `searchAthlete(name: string, grade: number): Promise<SearchAthleteMatch | null>` — matched on `(normalizedName, grade)`.

**After**: `searchAthlete(name: string, classYear: number): Promise<SearchAthleteMatch | null>` — matches on `(normalizedName, classYear)`.

**Caller impact**: any caller passing a `grade` value must be updated to pass `classYear` instead (FR-009). If the calling UI only has a `grade` value in hand (e.g., a not-yet-migrated context), it cannot reliably dedup-match — this is an accepted limitation, not solved by this feature (spec Assumptions).

## New: `validateClassYear(classYear: number): void`

Throws `InvalidClassYearError` if `classYear` is not an integer within `[currentYear - 60, currentYear + 10]` (FR-006). Mirrors `validateGrade()`'s signature and error-throwing convention exactly.
