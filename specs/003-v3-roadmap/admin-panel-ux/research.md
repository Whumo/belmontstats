# Phase 0 Research: Admin Panel UX Improvements

## 1. PIN revoke-without-reissue's audit action name

**Decision**: Add a new `pin_revoke` value to the existing `contribution_action` enum (`schema/contribution-record.ts`), distinct from the already-shipped `"revoke"` value.

**Rationale**: Verified against `lib/db/admin-games.ts`'s live `revokeAndReissuePin()` — it already writes a `contributionRecord` with `action: "revoke"`, but that function actually *reissues* a working new PIN atomically; it never leaves a game without valid access. The genuinely new, dangerous capability this feature adds (revoke with no reissue, can lock the crew out) needs its own distinct, honestly-named audit action rather than overloading the existing `"revoke"` value (which would make historical audit records ambiguous about whether a given "revoke" entry left the game accessible or not). Renaming the existing value was considered and rejected — it's already shipped, already has live data, and this pass shouldn't touch unrelated shipped behavior (DES-007: don't refactor surrounding code when fixing/adding something else).

**Alternatives considered**: Reusing `"revoke"` for both — rejected, conflates two audit-meaningfully-different actions. Renaming the existing enum value — rejected, unnecessary churn on shipped data/code outside this feature's scope.

## 2. Bulk approval's audit trail

**Decision**: No new bulk-specific audit action. Each athlete approved via "Add All" goes through the same `createRosterEntry()` call `resolvePendingAthlete()` already uses for one-at-a-time approval, which already writes a `contributionRecord` with `action: "create"` per athlete.

**Rationale**: Verified against `lib/db/backfill-review.ts` — `resolvePendingAthlete()` already delegates athlete creation to `createRosterEntry()`, which already carries its own audit write. "Add All" is architecturally just N calls to the same function in sequence (per-row, not one bulk statement — matches the ARCH-005/006 per-row-transaction precedent `bulkImportRoster()` already established), so it inherits N individual, correctly-attributed audit entries for free. No new audit code needed — satisfies FR-018 (audit trail requirement, resolved in `/speckit-clarify`) by construction.

**Alternatives considered**: One single `"bulk_create"` audit entry summarizing the whole batch — rejected; loses per-athlete traceability (who was added, exactly, in which specific write) that the existing per-row pattern already provides for free.

## 3. Session-status check mechanism

**Decision**: A new public `GET /api/admin/session-status` route returning `{ isAdmin: boolean }`, called from a small client component mounted inside the otherwise-unchanged, still-static `SiteHeader`.

**Rationale**: Verified against the 5 public pages' route files — `app/(public)/page.tsx`, `box-score/[gameId]/page.tsx`, `team/[teamId]/page.tsx`, `teams/page.tsx`, and `athlete/[athleteId]/page.tsx` all currently export `revalidate` for ISR caching. `SiteHeader` renders inside the shared public layout on every one of those routes. Calling `hasValidAdminSession()` (which reads cookies via `next/headers`) directly inside `SiteHeader` would force Next's App Router to treat the entire public site as dynamic on every request — silently converting every cached public page to force-dynamic for the sake of a link only admins ever see. The client-side-fetch approach keeps `SiteHeader` exactly as static as it is today; the trade-off (a brief pop-in of the Admin link after mount, not present in the initial HTML) is accepted as appropriate for a small, admin-only affordance.

**Alternatives considered**: Server-side check inside `SiteHeader` — rejected, verified to cause a real ISR regression. Middleware-based header injection — rejected as unneeded complexity (a new middleware file) for a problem the client-fetch approach already solves simply.

## 4. New-game duplicate detection

**Decision**: Reuse `lib/scraper/maxpreps-backfill.ts`'s existing `gameAlreadyExists()` function (confirmed present, already implements the `(team, date, opponent)` dedup key) for the manual new-game-creation path.

**Rationale**: One dedup rule, one implementation (DES-016 DRY) — a manually-created game and a sync-created game use the identical identifying tuple, so there's no reason for two separate duplicate-detection implementations that could drift.

## 5. "Looks Fine" vs. "Needs Review" grouping signal

**Decision**: A pending athlete group is eligible for "Looks Fine" only if (a) its event names show no inconsistency suggesting two people merged under one name, AND (b) its athlete name matches (exact or near-miss) an athlete already on a *current* roster, from which a grade can be confidently inferred by working backward from that athlete's current grade and the year gap to the historical season. Any group failing either condition routes to "Needs Review".

**Rationale**: Verified against `resolvePendingAthlete()` — grade is a required input with no reliable default; the one-at-a-time UI today defaults its grade `<select>` to "9" via local component state, which an admin must consciously override. An unspecified "Add All" would otherwise silently bulk-commit untouched rows at grade 9, a worse outcome than today's one-at-a-time flow. Requiring a *current* roster match as the inference basis is the only reliable signal available — there's no other stored historical-grade data to derive from.

**Alternatives considered**: Defaulting ungraded rows to a fixed value for bulk add — explicitly rejected (this is the exact failure mode the source design review's outside-voice pass caught as critical).

## 6. Near-miss name-typo threshold and partial-failure mechanism

**Decision**: Deferred to implementation-time tuning against real data — not resolved by this planning phase. The bulk partial-failure reporting reuses `bulkImportRoster()`'s existing `BulkImportLine`-shaped per-row outcome pattern (`{ line, status: "added" | "failed", reason? }`), adapted to per-athlete-group outcomes.

**Rationale**: Explicitly flagged as open in `spec.md`'s Assumptions, confirmed via `/speckit-clarify` as an accepted implementation-time detail rather than a planning-blocking decision — a starting threshold (e.g., Levenshtein distance ≤ 2) can be tuned once real backfill data is available, without changing the architecture.
