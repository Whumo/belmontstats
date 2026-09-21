# Implementation Plan: Public Site Design Overhaul

**Branch**: `003-v3-roadmap` | **Date**: 2026-09-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-v3-roadmap/design-overhaul/spec.md`

## Summary

Redesigns the team page (`app/(public)/team/[teamId]/page.tsx`) around a result/next-game highlight strip, a URL-driven season dropdown, and widget-style schedule cards that structurally separate game info/result/actions (fixing the current flat flex-wrap row that crams a link, `StatusPill`, and `EditGameButton` into one wrapping container). Extends the same single-column-mobile / multi-part-desktop policy to every existing public page at an 860px breakpoint. Adds a shared `formatOpponentName()` (suppress redundant in-state suffixes) and `formatDuration()` (raw-seconds → `mm:ss.cc`) used everywhere those values render. Reopens and completes the Pill/Button Shading audit sitewide (44×44px touch targets, WCAG AA color contrast). Adds three new pages: athlete career profile (reuses `lib/rollup`'s already-multi-season `getAthleteSeasonRollup()`), team/program multi-year history (needs a new cross-season query, since `getTeamSchedule()` is scoped to one `Team` row and season is a hard partition on `team`), and a public Alumni listing (consumes `class-year-alumni-model`'s `getAlumniBySport()` data layer). Technical approach: extends the existing single Next.js (App Router) + Tailwind + Postgres stack — no new services.

## Technical Context

**Language/Version**: TypeScript 5.9, Node.js 20+ (Next.js 15.5 App Router runtime) — unchanged.

**Primary Dependencies**: Next.js (App Router), Tailwind CSS 4.3, `lucide-react`, Drizzle ORM — unchanged. No new dependency required.

**Storage**: PostgreSQL via Supabase — same database. No new tables; one new cross-season query function (see `data-model.md`) and one query change (add `jerseyNumber` to `getTeamSchedule()`'s roster selection, a currently-missing column select, not a schema change).

**Testing**: Vitest (unit tests for `formatOpponentName()`/`formatDuration()`'s pure logic), Playwright (E2E + at minimum two viewport widths — below and above 860px — for the team page and the sitewide mobile-pass audit list), manual visual QA for the touch-target/contrast audit (not meaningfully unit-testable).

**Target Platform**: Web, Vercel (ISR pages) — unchanged. Season-switch loading state uses a standard `?season=` query param re-render (matches the existing ISR/ no-client-fetching pattern), not client-side data fetching.

**Project Type**: Web application (single Next.js codebase) — unchanged.

**Performance Goals**: "How is this team doing" answerable within 5 seconds of page load without scrolling (SC-001) — a layout/placement requirement, not a network-performance one; ISR keeps actual load time unchanged from today.

**Constraints**: Light-mode only — no dark-mode CSS is introduced (per founder direction 2026-09-21, spec Assumptions); mobile/desktop breakpoint fixed at 860px (resolved in `/speckit-clarify`, matches the already-wireframed team-page 2-column layout); touch targets ≥44×44px (resolved in `/speckit-clarify`); win/loss/tie colors meet WCAG AA (4.5:1, resolved in `/speckit-clarify`).

**Scale/Scope**: Same single-school scale. One redesigned page (team), 4 existing pages brought to the mobile/desktop policy (home, box score, athlete, search), 2 shared formatter functions, 1 sitewide pill/button audit, 3 new pages.

**Resolved during Phase 0** (see `research.md`):

- Cross-season query shape — resolved (research.md #1): a new `getTeamSeasonHistory(sport, gender)` function, since `Team` rows are partitioned per season by design (`unique().on(sport, gender, seasonId)` in `schema/team.ts`) with no existing query spanning them.
- Opponent-name in-state suffix detection — resolved (research.md #2): string-suffix match against the configured home-school state, applied in one shared formatter, not per-call-site logic.
- Jersey-number query gap — resolved (research.md #3): `getTeamSchedule()`'s roster `select` is missing `rosterEntry.jerseyNumber` entirely (verified against `lib/db/public-reads.ts`); one-line addition.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Rule | Status | Notes |
| --- | --- | --- |
| SEC-001 SQL Parameterization | ✅ PASS | Drizzle ORM throughout; no raw SQL for the new cross-season query. |
| SEC-002 Secrets Handling | ✅ PASS | No new secrets. |
| SEC-003 Auth on Every Route | N/A | All touched surfaces are public, unauthenticated pages by design (unchanged from 001). |
| ARCH-001 Service-Layer Boundary | ✅ PASS (design intent) | `formatOpponentName()`/`formatDuration()` live in `lib/game/labels.ts` (alongside the existing `formatSportLabel`/`formatStatusLabel`); `getTeamSeasonHistory()` lives in `lib/db/public-reads.ts`. Page components stay presentational. |
| ARCH-002 Audit Trail | N/A | No mutation — every touched surface is a read-only public page. |
| DES-001 YAGNI | ✅ PASS | Per-page desktop layouts beyond the team page are NOT individually designed this pass (spec's explicit NOT-in-scope) — the policy is decided, each page's specific arrangement is implemented against the same 860px/multi-part rule without inventing new patterns per page. |
| DES-016 DRY | ✅ PASS | `formatOpponentName()` used everywhere an opponent name renders (team page, box score, search, new pages) — one implementation, not per-page duplication, directly fixing the consistency gap the source design review's outside-voice pass flagged. |
| DES-033/036 Convention over Configuration | ✅ PASS | The result/info/actions 3-region card structure (team page) is documented as a named house convention for future list-row UI, not a one-off. |
| TEST-001–005 | ✅ PASS (design intent) | Unit tests for both formatters' edge cases (in-state/out-of-state opponent, sub-minute/multi-minute durations); Playwright viewport tests for the mobile/desktop split. |
| QA-001 Quality Gates | ✅ PASS (deferred to CI) | Unchanged process. |

**Verdict**: All gates pass. No Complexity Tracking justification needed.

## Project Structure

### Documentation (this feature)

```text
specs/003-v3-roadmap/design-overhaul/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── formatters.md
│   ├── cross-season-query.md
│   └── new-pages.md
└── tasks.md               # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
lib/
├── game/
│   └── labels.ts                        # MODIFIED — adds formatOpponentName(), formatDuration()
└── db/
    └── public-reads.ts                  # MODIFIED — getTeamSchedule() roster select gains
                                           #   jerseyNumber; NEW getTeamSeasonHistory(sport, gender)

app/(public)/
├── team/[teamId]/
│   ├── page.tsx                         # MODIFIED — highlight strip, season dropdown, widget
│   │                                     #   cards, 2-column desktop ≥860px, jump-to-roster link
│   └── season-select.tsx                # NEW — URL-driven <select>, loading state
├── page.tsx                             # MODIFIED — mobile/desktop pass verification
├── box-score/[gameId]/page.tsx          # MODIFIED — mobile/desktop pass, formatDuration(),
│                                         #   formatOpponentName()
├── athlete/[athleteId]/
│   ├── page.tsx                          # MODIFIED — mobile/desktop pass
│   └── career/
│       └── page.tsx                      # NEW — Athlete Career Profile page (reuses
│                                         #   getAthleteSeasonRollup())
├── team/[teamId]/history/
│   └── page.tsx                          # NEW — Multi-Year Program History page (uses
│                                         #   getTeamSeasonHistory())
├── alumni/
│   └── page.tsx                          # NEW — Public Alumni page (consumes
│                                         #   class-year-alumni-model's getAlumniBySport())
└── search/                               # MODIFIED (mobile/desktop pass only — search UI
                                          #   wiring itself belongs to search-architecture)

components/
├── status-pill.tsx                       # MODIFIED (if audit finds gaps — see contracts/formatters.md)
└── game-card.tsx                         # NEW — the widget-style result/info/actions card,
                                          #   documented as the house convention for list rows

tests/
├── unit/                                  # + labels.test.ts (formatOpponentName, formatDuration)
├── integration/                          # + getTeamSeasonHistory query
└── e2e/                                   # + team page at 2 viewport widths, new pages' sparse-state
```

**Structure Decision**: Additive within the existing `app/(public)/`, `lib/`, `components/` structure. Three genuinely new routes (`athlete/[athleteId]/career`, `team/[teamId]/history`, `alumni`) follow the existing file-per-route App Router convention — no new routing pattern. The pill/button shading audit (spec's explicitly-flagged follow-up sweep) is scoped as its own task group in `tasks.md`, touching whatever existing components the grep-and-review sweep finds, not enumerated here since it's audit-driven rather than a fixed file list.

## Complexity Tracking

*No violations to justify — see Constitution Check above.*
