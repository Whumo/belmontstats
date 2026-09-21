# Quickstart: Validating the Public Site Design Overhaul

## Prerequisites

- Local dev environment running (`npm run dev`), seeded dev DB with at least one team that has multiple seasons of games, one athlete with jersey number set and one without, one time-type (XC/track) result recorded.
- Browser dev tools set to test both <860px and ≥860px viewport widths.

## Scenario 1 — Team page at-a-glance summary (User Story 1)

1. Open `/team/{teamId}` for a team with at least one completed game.
2. **Expected**: the most recent result or next game is visible above the schedule, no scrolling needed.
3. Resize below 860px.
4. **Expected**: schedule and roster stack in one column; a "jump to roster" link is present near the top.
5. Resize to ≥860px.
6. **Expected**: schedule and roster appear side by side.

## Scenario 2 — No overlapping schedule rows

1. On the same team page, inspect several schedule rows at both viewport widths.
2. **Expected**: date/opponent text, result, and status/edit controls never overlap or wrap into each other.

## Scenario 3 — Opponent name formatting consistency (FR-008)

1. Find a game against an in-state opponent (MaxPreps-sourced with a `(MA)` suffix) and one against an out-of-state opponent.
2. Check its display on the team page, the box score, and search results.
3. **Expected**: the in-state suffix is suppressed everywhere; the out-of-state suffix is shown everywhere — same rule, every surface.

## Scenario 4 — Time-based results are readable (FR-010)

1. Open a box score for a cross country/track game with recorded results.
2. **Expected**: times render as `mm:ss.cc`, not a raw decimal.

## Scenario 5 — New pages render, including sparse state (User Stories 3-5)

1. Open `/athlete/{athleteId}/career` for an athlete with only one season recorded.
2. **Expected**: reads as complete, not a stub.
3. Open `/team/{teamId}/history` for a team with only 1-2 seasons.
4. **Expected**: positive "building history" message, not a broken-looking table.
5. Open `/alumni`.
6. **Expected**: graduated athletes (if any exist from `class-year-alumni-model`) grouped by sport; sparse-state message if none yet.

## Scenario 6 — Touch targets and contrast

1. Inspect any clickable pill/button on a public page (e.g., a `StatusPill`, an edit button) with dev tools.
2. **Expected**: computed size ≥44×44px.
3. Inspect win/loss/tie color pairings with a contrast checker.
4. **Expected**: ≥4.5:1 contrast ratio (WCAG AA).

## Validation commands

```bash
npm run typecheck
npm run test              # unit: formatOpponentName, formatDuration
npm run test:e2e           # E2E at 2 viewport widths (team page + sitewide mobile-pass pages)
```
