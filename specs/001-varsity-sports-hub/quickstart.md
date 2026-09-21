# Quickstart: Validating Varsity Sports Hub (v1)

Proves the critical end-to-end path works: an administrator sets up a
season, the stats crew submits a box score, and a fan (plus AI search)
can see and query the result. See `data-model.md` for entity shapes and
`contracts/` for exact request/response formats — not duplicated here.

## Prerequisites

- Node.js 20+, a Supabase project (free tier) with its connection string,
  a Gemini API key, and this repo's `config/school.config.ts` filled in
  for Belmont (name, colors, sport/team list per the config schema in
  `data-model.md`). Rate limiting (admin-login, AI-search) uses the same
  Supabase Postgres DB — no separate service (research.md #3, amended
  2026-09-07).
- Environment variables set (see `.env.example`): `DATABASE_URL`,
  `GEMINI_API_KEY`, `ADMIN_SECRET`, `CRON_SECRET`.

## Setup

```bash
npm install
npx drizzle-kit push      # applies schema/migrations to the Supabase DB
npm run dev
```

## Validation Scenario 1 — Admin sets up a season and roster

1. Visit `/admin/login`, enter `ADMIN_SECRET` → redirected to `/admin/games`.
2. Create a `Season` (e.g., "Fall 2026") and a `Team` (e.g., "Girls Cross
   Country, Fall 2026") — see `data-model.md` Team/Season.
3. Add 2-3 `Athlete` records and link them to the team via `RosterEntry`.

**Expected**: the team appears on the public `/team/[teamId]` page with an
empty schedule ("no games scheduled yet" — spec.md User Story 2, Acceptance
Scenario 4).

## Validation Scenario 2 — A game is scheduled and stats are submitted

1. Trigger the external schedule sync (or, before `T9`/scraper is built,
   seed one `Game` row directly for the test team) — `game_status` starts
   as `scheduled`.
2. Advance the game's date to "today or earlier" (or seed it that way) —
   confirm the public box-score page shows the "stats pending" state, not
   a blank page (spec.md User Story 2, Acceptance Scenario 3).
3. Visit `/entry/[gameId]`, enter the game's PIN, fill in stats for 2+
   athletes, enter a contributor name, submit. See `contracts/entry-
submit.md` for the exact request shape.

**Expected**: `game_status` becomes `stats_submitted`; the public box-score
page now shows the full statistical record (User Story 2, Scenario 2); a
`ContributionRecord` row exists with the submitted name, `action: submit`,
and an IP address.

## Validation Scenario 3 — Double-submission does not duplicate data

1. Submit the same PIN + same stats twice in rapid succession (simulating
   a double-click or network retry).

**Expected**: exactly one set of stat rows exists for the game — no
duplicates (FR-011, `contracts/entry-submit.md`).

## Validation Scenario 4 — Editing a box score

1. Revisit `/entry/[gameId]` with the same PIN, change one athlete's stat
   value, resubmit.

**Expected**: `game_status` becomes `corrected`; the public page reflects
the updated value; a second `ContributionRecord` row exists with
`action: edit` (FR-006, FR-027).

## Validation Scenario 5 — Athlete season rollup

1. Repeat Scenario 2 for a second game involving the same athlete, on a
   different team (if the athlete plays two sports) or the same team.
2. Visit `/athlete/[athleteId]`.

**Expected**: statistics from both games are aggregated on one page,
showing "2 of 2 games recorded" if that's the athlete's full schedule so
far, or the correct X-of-Y count if more games remain unplayed (FR-004,
User Story 3).

## Validation Scenario 6 — AI search

1. Visit `/search`, ask a question about the athlete/game from Scenario 2
   (e.g., "How many goals did [athlete] score?").

**Expected**: a grounded answer referencing the actual submitted stat,
with a working link to the athlete's or game's real page (`contracts/ai-
search.md`, FR-020). Verify the answer contains no PIN, admin, or
contributor-identity data (FR-021).

## Validation Scenario 7 — Admin revokes a PIN

1. From `/admin/games`, revoke the PIN for the game used above.
2. Attempt to submit/edit using the old PIN.

**Expected**: rejected with the "link is no longer valid" message
(`contracts/admin-auth.md`, `contracts/entry-submit.md`).

## Validation Scenario 8 — Resilience

1. Simulate a brief database outage while requesting an already-visited
   public page (ISR-cached).

**Expected**: the page still loads (SC-007). Simulate a database
connection error on an uncached request — expect the friendly retry page,
not a raw 500 (`docs/v1/v1-eng-review.md` Failure Modes table).
