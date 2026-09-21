# Contract: Backfill Review — `classYear` addition

Extends `lib/db/backfill-review.ts`'s `resolvePendingAthlete()`.

## `resolvePendingAthlete(input)`

**Input** (`ResolvePendingInput`) gains:

```ts
classYear?: number; // FR-007 — required when action === "create", same conditional-requirement pattern as the existing `grade` field
```

**Behavior change**: when `input.action === "create"`, `classYear` is passed through to the internal `createRosterEntry()` call unchanged in shape (this function already delegates athlete creation to `createRosterEntry()`, so it inherits `roster-admin.md`'s contract automatically — no separate validation path to maintain).

**Unchanged**: the `"ignore"` action path, the per-pending-row `attachAthleteResult()` loop, and the final deletion of resolved `gamePendingResult` rows.

**UI impact**: `app/admin/(protected)/backfill-review/backfill-review-list.tsx`'s resolution form gains a `classYear` input alongside the existing `grade` input, matching the roster-add form's field pair.
