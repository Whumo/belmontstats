# Contract: Backfill Review — Looks Fine / Needs Review + Add All

## `listPendingAthletes()` (`lib/db/backfill-review.ts`) — MODIFIED

Return type gains `confidence` and `inferredGrade` per `data-model.md`. Grouping logic (research.md #5):

1. Event-consistency check: event names/distances for the group don't suggest two real people merged under one name (heuristic threshold — implementation-time tuning, research.md #6).
2. Roster-match check: `athleteName` matches (exact or near-miss, same tunable threshold) an athlete on a *current* roster.
3. If both pass: `confidence: "looksFine"`, `inferredGrade` computed by working backward from the matched athlete's current grade and the year gap between now and the pending group's season.
4. Otherwise: `confidence: "needsReview"`, `inferredGrade: null` — routes to the unchanged one-at-a-time UI.

## `POST /api/admin/backfill-review/add-all` (NEW)

**Request**: `{ teamId: string }`

**Response** (200): `{ results: AddAllResult[] }` (per-group outcome, `data-model.md`).

**Behavior**: `lib/db/backfill-review.ts`'s new `addAllLooksFine(teamId, ipAddress)` — for every `"looksFine"`-grouped pending athlete on that team, calls `resolvePendingAthlete({ action: "create", grade: inferredGrade, ... })`. Each call is independently try/caught; a failure on one group doesn't stop the rest (mirrors `bulkImportRoster()`'s existing per-line isolation).

**Client contract** (FR-015): the "Add All" button requires one explicit confirmation ("Add {n} athletes at their shown grades?") before this endpoint fires. While the request is in flight, the "Looks Fine" section shows a disabled/pending state (FR-017). On response, each group's row shows its outcome (added, or the failure reason) — matches the existing `bulkImportRoster()` UI precedent for reporting per-line results, not a single pass/fail toast.

**No batch cap** (resolved in `/speckit-clarify`): the entire "Looks Fine" group commits in one call regardless of size — the per-group try/catch isolation is what makes this safe at any size, not a batch-size limit.
