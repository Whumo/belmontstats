# Contract: ExternalStatSource Attach-Only Sync

**Module**: `lib/scraper/stat-sync.ts`, called by both the manual trigger
(`contracts/sync-status.md`) and the weekly cron — this is the shared
logic both entry points run under the lock, not a route contract in the
HTTP sense.

**Maps to**: FR-027, FR-028, FR-035, FR-036, FR-037, FR-047

## Interface

See `data-model.md`'s `ExternalStatSource`/`ExternalStatResult` shapes.
`swimcloud-source.ts` and `milesplit-source.ts` each implement
`fetchResults` for their respective sites; `stat-sync.ts` is written once,
generic over the interface, and unit-tested against a fake source
(mirrors `tests/integration/scraper.test.ts`'s existing fake-source
pattern for `ExternalScheduleSource`).

**Not the same code path as the historical backfills** (User Stories 5, 6,
9 — `scripts/backfill-maxpreps.ts`, `backfill-milesplit.ts`,
`backfill-swimcloud.ts`, added `/speckit-plan` re-run): the historical
scripts reuse the same `ExternalStatSource` adapters for fetching, but DO
create Game rows for games that don't yet exist (dedup-checked via
FR-026's (team, date, opponent) key), unlike `stat-sync.ts` here, which
never creates a Game under any circumstance. Two different consumers of
the same fetch adapter, with deliberately different write behavior — see
FR-014 (historical backfills' duplicate handling) vs. FR-027/028 (ongoing
sync's attach-only rule) in spec.md.

## Attach logic (per result)

```
for each ExternalStatResult:
  1. Match an existing Game by (team, date) — FR-026's key, reused.
     NOT FOUND → log + skip (never create a Game — FR-027/028's core
     invariant). Does NOT count as a sync failure for FR-038 purposes;
     a meet with no matching Game is an expected edge case (Edge Cases),
     not an error.
  2. FOUND → for each athleteResult, match against RosterEntry by name
     (best-effort; unmatched name → logged, result still saved without
     athlete attribution — spec.md Edge Cases, "athlete-level attribution
     can be completed later").
  3. Insert into the appropriate stat table:
     - swimming shape (no resultType field, or resultType present) →
       gameStatSwimming
     - diving shape (no resultType, judged score) → gameStatDiving
     - crossCountry / trackAndField → their existing tables, unchanged
       from 001's shapes
  4. Set Game.gameStatus = "stats_synced" (FR-036) — UNLESS the game's
     current status is already "stats_synced" or a value reachable only
     via FR-047's human edit path; a re-sync of an already-synced game
     re-attaches/updates rows but does not regress a human correction.
     See "Sync vs. edit precedence" below.
```

## Sync vs. edit precedence (FR-047)

A game can receive writes from two different actors over its lifetime:
the automated sync (this contract) and a human via the FR-047 edit flow
(`app/entry/[gameId]`, same PIN-protected form every sport uses for
corrections). Precedence rule: **the sync never overwrites a row a human
has since corrected.** Concretely: `stat-sync.ts` upserts rows keyed by
`(gameId, athleteId, eventName)` — if a later sync run re-fetches the same
event for the same athlete, it updates the row **only if** no
`ContributionRecord` with `action: "edit"` exists for that `(gameId,
athleteId)` pair since the row was last sync-written. This is the same
"don't silently overwrite a human's correction with stale automation"
principle every sync-vs-manual system needs, made concrete against this
project's existing `ContributionRecord` audit trail rather than a new
mechanism.

## The 3 call sites gating on stats presence (FR-036)

Per `docs/v2/v2-eng-review.md` Section 3 Finding 4, these 3 existing call
sites currently gate on the literal values `"stats_submitted"` /
`"corrected"` and MUST be updated to also accept `"stats_synced"`:

| File | Current check | Change |
| --- | --- | --- |
| `lib/ai-search/context.ts:42` | `g.status !== "stats_submitted" && g.status !== "corrected"` | Also exclude when `!== "stats_synced"` |
| `app/(public)/box-score/[gameId]/page.tsx:54` | `meta.status === "stats_submitted" \|\| meta.status === "corrected"` | Also render when `=== "stats_synced"` |
| `app/admin/(protected)/games/page.tsx` `STATUS_ORDER`/`groupByStatus` | Groups on the 4 original statuses | Extend `STATUS_ORDER` and the `groups` record to include all 7 values (also required by FR-042's `StatusPill` tiering) |

`lib/db/box-score.ts`'s write path (the FR-047 edit flow, not the sync)
keeps setting `newStatus = isEdit ? "corrected" : "stats_submitted"` for
every sport it already handles — for the 4 auto-synced sports, `isEdit`
is always `true` by construction (FR-047 only allows editing a game
already at `stats_synced`, never a fresh submission), but per the
"Sync vs. edit precedence" rule above and FR-036's human/script
distinction, a human edit of a synced game should NOT flip the status to
`"corrected"` — it stays `"stats_synced"` (a script populated this game;
a human touching one field doesn't change who's now considered its
primary source). This is a deliberate divergence from every other sport's
`isEdit → "corrected"` rule, scoped specifically to these 4 sports'
`stats_synced` games — `lib/db/box-score.ts`'s status-transition logic
needs a sport/current-status-aware branch here, not a blanket rule change.
