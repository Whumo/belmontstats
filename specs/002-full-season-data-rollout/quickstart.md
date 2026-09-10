# Quickstart: Validating Full-Season Data Rollout (v2)

Proves the critical new paths work: an administrator sets up the full
season structure and fall rosters, a Rugby box score is recorded, a
swim/track result syncs automatically, and a human corrects a synced
result. See `data-model.md` for entity shapes and `contracts/` for exact
request/response formats — not duplicated here. Assumes 001's quickstart
scenarios (`specs/001-varsity-sports-hub/quickstart.md`) already pass —
this feature is additive.

## Prerequisites

- Same env as 001 (`DATABASE_URL`, `ADMIN_SECRET`, `CRON_SECRET`), plus
  `config/school.config.ts` updated with Rugby/Track/Outdoor Track and the
  Boys Volleyball `genders` extension (`data-model.md` Config changes).
  Real MaxPreps/MileSplit/SwimCloud team URLs are NOT required for
  Scenarios 1-4 below — Scenario 5 (sync) can be validated against a fake
  `ExternalStatSource` (`tests/helpers/`) exactly as 001's scraper tests
  already do, without live scraping.

## Setup

```bash
npm install
npx drizzle-kit push      # applies the 3 new migrations (data-model.md)
npm run dev
```

## Validation Scenario 1 — Season/team structure is correct

1. Visit any team's public page for each of Belmont's confirmed sport/
   gender/season combinations (spec.md FR-001).

**Expected**: every team is grouped under the correct season heading;
Track (indoor) and Outdoor Track appear as two fully independent teams
(User Story 1, Acceptance Scenario 1-2). Wrestling, golf, football, and
basketball appear nowhere on the site (Acceptance Scenario 3).

## Validation Scenario 2 — Admin enters a fall roster, both ways

1. Log in at `/admin/login`. Visit the new `/admin/rosters` (FR-041).
2. One-at-a-time: add an athlete already known (via a prior team) by
   name+grade — confirm the search/reuse suggestion card appears and
   "Use existing" adds them without creating a duplicate `Athlete`
   (FR-022, `contracts/roster-admin.md`).
3. Bulk paste: paste a multi-line roster with one deliberately malformed
   line — confirm the line-by-line result list shows valid lines as
   "Added" and the bad line with its specific reason (FR-021).
4. Visit the roster-completion dashboard section — confirm a team with 0
   entries shows under "Needs a roster," clicking it jumps directly into
   that team's entry form (FR-023).

**Expected**: all six fall teams' rosters are fully enterable through this
one screen; `SC-005`/`SC-008`'s pace requirements hold informally (no
progress-feedback UI — declined during design review, tracked in
TODOS.md).

## Validation Scenario 3 — Season/Team creation is live immediately

1. From `/admin/rosters`, create a new Team for an already-configured
   sport (e.g. next Girls Soccer season).

**Expected**: `201` response; the team's public page is visible
immediately, not after a delayed ISR refresh (FR-020, SC-008).

## Validation Scenario 4 — Rugby box score, full flow

1. Seed (or sync) a scheduled Rugby game.
2. Visit `/entry/[gameId]`, enter the PIN, submit tries/conversions/
   penalty goals for 2+ athletes, including one all-zero submission.

**Expected**: reuses the exact 001 entry-form flow end-to-end (FR-004) —
box score saves, status becomes `stats_submitted`, public box-score page
renders the new Rugby stat line, all-zero submission succeeds (Edge
Cases).

## Validation Scenario 5 — Automated sync attaches, never creates

1. Seed a scheduled swim & dive Game (created by the existing MaxPreps
   schedule sync, as normal).
2. Run `stat-sync.ts` against a fake `ExternalStatSource` returning both a
   swimming-shape and a diving-shape result for that game's `(team,
   date)`, plus one result with no matching Game.

**Expected**: the matching result attaches — `gameStatSwimming` and
`gameStatDiving` rows both exist, `game_status` becomes `stats_synced`,
the public box-score page renders swimming and diving as two independent
sections (FR-037). The non-matching result is logged and skipped — no new
`Game` row is created anywhere (FR-027/028, SC-013).

## Validation Scenario 6 — No fallback for never-synced meets, but editable once synced

1. Seed a second swim/dive Game whose date has passed with zero sync
   coverage.
2. Visit its public page.

**Expected**: status shows the distinct "no data available" state
(FR-034, SC-012), NOT "Stats pending." No PIN-entry link is offered
anywhere for this game (FR-031).

3. Now re-run Scenario 5's sync for this same game so it reaches
   `stats_synced`.
4. Visit `/entry/[gameId]` with its PIN and correct one athlete's time, or
   add a missing athlete's result.

**Expected**: the edit succeeds (FR-047) — this is the one path where
these 4 sports' games ARE editable. `game_status` stays `stats_synced`
(not `corrected` — `contracts/stat-sync.md` "Sync vs. edit precedence").
A later re-sync of the same event does NOT overwrite this human
correction.

## Validation Scenario 7 — Sync lock prevents a race

1. Start a manual sync trigger (`POST /api/admin/sync/swimcloud`) that
   takes a moment to complete (or mock a slow fake source).
2. While it's in progress, trigger it again (simulating the cron firing
   concurrently).

**Expected**: the second call returns `409 SyncInProgressError`
immediately (FR-046) — no race, no dropped games from concurrent writes.

## Validation Scenario 8 — Sync-health alert

1. Manually set `sync_status.last_success_at` to 15+ days ago for one
   source.
2. Visit `/admin/sync`.

**Expected**: the amber-accented warning banner appears, naming the stale
source and its last-success date (FR-038, SC-014).

## Validation Scenario 9 — StatusPill differentiates 7 states

1. Visit `/admin/games` with at least one game in each of the 7
   `game_status` values represented.

**Expected**: three visually distinct pill tiers render (maroon /
gray-outline / navy) per FR-042 — not one undifferentiated style across
all 7.

## Validation Scenario 10 — Wrestling/golf/track_and_field fully gone

1. Query the database directly for any `Team`/`Game`/`RosterEntry` row
   with `sport IN ('wrestling', 'golf', 'track_and_field')`.

**Expected**: zero rows (FR-039, FR-049, hard-delete migration) — confirms
Migration 3 ran, not just the config-level removal. `track_and_field` is
gone entirely, not renamed to `"track"` or `"outdoor_track"` (FR-049,
added `/speckit-plan` re-run).

## Validation Scenario 11 — SwimCloud historical backfill (User Story 9)

1. Run `scripts/backfill-swimcloud.ts` against a fake `ExternalStatSource`
   returning 2025-26 swimming and diving results for a swim & dive team.

**Expected**: individual 2025-26 results appear on the relevant athlete
and team pages, swimming and diving both represented (FR-033, SC-011).
Unlike Scenario 5's ongoing sync, this backfill DOES create a Game row
for a played game that doesn't yet exist in the database, dedup-checked
via FR-026's (team, date, opponent) key — re-running the script does not
create a duplicate (FR-014). A team whose SwimCloud page can't be parsed
is skipped with a logged failure; the rest of the run completes (FR-016).
