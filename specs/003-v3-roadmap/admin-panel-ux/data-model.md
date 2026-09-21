# Phase 1 Data Model: Admin Panel UX Improvements

## `contribution_action` enum (`schema/contribution-record.ts`) — MODIFIED

```ts
export const contributionActionEnum = pgEnum("contribution_action", [
  "submit",
  "edit",
  "revoke",      // existing — actually means "regenerate/reissue" (admin-games.ts's revokeAndReissuePin)
  "create",
  "remove",
  "pin_revoke",  // NEW — true revoke-without-reissue (research.md #1)
]);
```

Additive enum value — `npm run db:push`. No existing rows change meaning; historical `"revoke"` entries remain correctly interpreted as regenerate/reissue events.

## `Game` (`schema/game.ts`) — UNCHANGED (consumed, not modified)

`pinHash`/`pinRevoked` already exist and already support both the existing regenerate flow and the new true-revoke flow: true revoke sets `pinRevoked: true` without replacing `pinHash` (so no valid PIN exists until a subsequent regenerate) — no schema change needed, this is an existing-column write pattern the new `revokePin()` function uses differently from `revokeAndReissuePin()`.

## `AdminGameRow` (`lib/db/admin-games.ts`) — MODIFIED

```ts
export interface AdminGameRow {
  gameId: string;
  team: string;
  opponent: string;
  date: string;
  homeAway: "home" | "away";     // NEW — needed for the edit panel's pre-filled form
  gameStatus: GameStatus;
  pinStatus: "active" | "revoked"; // NEW — derived from game.pinRevoked, shown on the list row
}
```

## `PendingAthleteGroup` (`lib/db/backfill-review.ts`) — MODIFIED

```ts
export interface PendingAthleteGroup {
  teamId: string;
  sport: SportName;
  gender: Gender;
  athleteName: string;
  resultCount: number;
  eventNames: string[];
  confidence: "looksFine" | "needsReview"; // NEW — research.md #5
  inferredGrade: number | null;             // NEW — only set when confidence === "looksFine"
}
```

`listPendingAthletes()` gains the grouping/inference step: for each group, attempts a name match against current `RosterEntry`/`Athlete` rows (via a variant of the existing `searchAthlete()` matching logic); if found, infers grade by working backward from that athlete's current grade and the year gap to the pending group's season; sets `confidence: "looksFine"` only when both the event-consistency check and the grade inference succeed.

## `AddAllResult` (`lib/db/backfill-review.ts`) — NEW

```ts
export interface AddAllResult {
  athleteName: string;
  status: "added" | "failed";
  athleteId?: string;
  reason?: string;
}

export async function addAllLooksFine(
  teamId: string,
  ipAddress: string,
): Promise<AddAllResult[]>;
```

Iterates every `"looksFine"`-grouped pending athlete for the team, calling `resolvePendingAthlete()` per group (research.md #2 — inherits the existing per-athlete `contributionRecord` audit write via `createRosterEntry()`), collecting per-group outcomes in the same shape `bulkImportRoster()`'s `BulkImportLine[]` already established. A failure on one athlete does not stop the remaining ones (ARCH-005/006, matches the existing bulk-CSV precedent).

## Migrations

One schema change (`npm run db:push`):

1. **Add `pin_revoke` to `contribution_action` enum** — additive, no data migration needed.
