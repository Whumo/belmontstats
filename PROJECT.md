# Project: Varsity Sports App - Release 1.3 alpha / 1.0

## Architecture
Varsity Sports App is a Next.js (App Router) varsity athletics management application backed by Drizzle ORM (PostgreSQL), Tailwind CSS v4, Lucide icons, and Vitest.
The application separates public views, administrative management (`app/admin/`), and pin-protected game-day stat entry (`app/entry/[gameId]/`).
Release 1.3 alpha delivers:
- Class year alumni model & backfill (Step 2)
- Search architecture & semantic AI search (Step 3)
- Design overhaul & varsity athletic aesthetics (Step 4)
- Admin panel UX & game management (Step 5)
- Automated duplicate athlete merge scripts (`scripts/merge-duplicate-athlete-names.ts`)
- Redesigned game-day stat-entry interfaces replacing legacy numeric grids:
  - Invasion Family (soccer, field hockey, lacrosse, ice hockey) featuring accordions, goalkeeper toggles, penalty minutes/infraction tracking, SVG shot chart, derived metrics, unattributed buckets, and live auto-tallies.
  - Diamond Family (baseball, softball) scorebook card entry.
  - Volleyball set-based card entry.
  - Tennis match flight entry.
- Framer Motion smooth photo crossfades (AnimatePresence) and entrance animations for home sections and scoreboard.
- Dedicated /about page with authentic high school stats crew workflow, scraper sync details, and school athletic history.
- Livelier home page with hero photography slideshow, recent results scoreboard strip, and upcoming games schedule.
- Version renaming to 1.3 alpha and documentation directory renaming (1.1, 1.2, 1.3-alpha).


## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Git Tooling & Step 2-5 Commit | Install Git CLI, commit 177 uncommitted files for Steps 2–5 and merge scripts bypassing gates | M1 | ORIGINAL_REQUEST R1 |
| 2 | Duplicate Athlete Script Verification | Check and execute `scripts/merge-duplicate-athlete-names.ts` with conflict resolution and automated flag | M1 | ORIGINAL_REQUEST R2 |
| 3 | Field Hockey Unblock | Remove `field_hockey` from `NO_STAT_ENTRY_SPORTS` to enable stat entry | M2 | specs/003-v3-roadmap/ |
| 4 | Roster Jersey Number Query | Update `getEntryPageData` in `lib/db/entry-page-data.ts` to include `jerseyNumber` from `rosterEntry` | M2 | docs/1.3-alpha/v3-design-review-stat-entry-form.md |
| 5 | Invasion Accordion Layout | Athlete cards with jersey number, name, and done/not-done completion status circles | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md § Decision 4 |
| 6 | Goalkeeper Conditional Toggle | Reveal saves and goals allowed when toggled as active goalkeeper | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md § Decision 5 |
| 7 | Discipline & Ice Hockey Penalties | Foul/card tracking and Ice Hockey penalty minutes (PIM) with infraction types | M3 | ORIGINAL_REQUEST R3, docs/1.3-alpha/v3-step5-admin-panel-ux-plan.md |
| 8 | Interactive Pitch Shot Chart | SVG pitch with tap-to-place shot markers (Goal, On Target, Off Target, Blocked) and shot log | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md § Decision 7 |
| 9 | Derived Shooting Metrics | Derive athlete Goals, Shots, and SOG dynamically from shot chart markers without manual typing | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md § Decision 9 |
| 10 | Team Auto-Tally Summary Strip | Real-time computed team totals rollup header | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md § Decision 2 |
| 11 | Unattributed Bucket Pseudo-Row | Capture unclaimed fouls, cards, and shots where athlete was unrecorded | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md § Decision 3 |
| 12 | Draft Autosave | LocalStorage persistence of in-progress stat entries | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md § Decision 8 |
| 13 | Invasion Submission Adapter | Serialize derived UI stats into existing `POST /api/entry/[gameId]` schema | M3 | docs/1.3-alpha/v3-design-review-stat-entry-form.md |
| 14 | Diamond Sports Entry Form | Redesigned batting and fielding card interface with live team auto-tallies | M4 | ORIGINAL_REQUEST R3, docs/1.3-alpha/v3-step5-admin-panel-ux-plan.md |
| 15 | Volleyball Entry Form | Redesigned set-by-set stat card interface with auto-tallied team totals | M4 | ORIGINAL_REQUEST R3, docs/1.3-alpha/v3-step5-admin-panel-ux-plan.md |
| 16 | Tennis Entry Form | Redesigned match-flight card interface with result and set score tracking | M4 | ORIGINAL_REQUEST R3, docs/1.3-alpha/v3-step5-admin-panel-ux-plan.md |
| 17 | Automated Verification & Clean Tree | Vitest test suite, TypeScript typecheck, ESLint, and clean git commit | M5 | ORIGINAL_REQUEST Acceptance Criteria |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Environment & Commit (R1 & R2) | Install Git, commit 177 uncommitted files, verify duplicate athlete merge script | none | DONE |
| M2 | Roster & Sport Config (R3 Foundation) | Enable field hockey entry, expose jersey numbers in entry page data | none | DONE |
| M3 | Invasion Stat-Entry & Shot Chart (R3) | Accordions, goalkeeper toggle, PIM, SVG shot chart, derived stats, auto-tallies | M2 | DONE |
| M4 | Diamond, Volleyball, Tennis Forms (R3) | Sport-specific entry forms for diamond, volleyball, and tennis | none | DONE |
| M5 | Quality Assurance & Clean Working Tree | Unit tests for new components, typecheck, lint, clean git commit | M1, M3, M4 | DONE |

## Interface Contracts
### `app/entry/[gameId]/entry-form.tsx` ↔ Sport Family Components
- `InvasionEntryForm`:
  - Props: `gameId: number`, `sport: string`, `roster: Array<{ id: number; firstName: string; lastName: string; jerseyNumber: number | null }>`
  - Output payload on submit: serialized to `{ athletes: Record<number, { goals: number; assists: number; shots: number; saves: number }> }` for `POST /api/entry/[gameId]`
- `DiamondEntryForm`:
  - Props: `gameId: number`, `roster: Array<{ id: number; firstName: string; lastName: string; jerseyNumber: number | null }>`
  - Output payload: serialized to `atBats, hits, runs, rbis, walks, strikeouts`
- `VolleyballEntryForm`:
  - Props: `gameId: number`, `roster: Array<{ id: number; firstName: string; lastName: string; jerseyNumber: number | null }>`
  - Output payload: serialized to `kills, assists, digs, aces, blocks`
- `TennisEntryForm`:
  - Props: `gameId: number`, `roster: Array<{ id: number; firstName: string; lastName: string; jerseyNumber: number | null }>`
  - Output payload: serialized to `matchResult, setsWon, setsLost`

## Code Layout
- `app/entry/[gameId]/`:
  - `page.tsx`: Server component loader
  - `entry-form.tsx`: Router component delegating to family-specific forms
  - `invasion-entry-form.tsx`: Accordion, goalkeeper toggle, auto-tally, unattributed row, localStorage draft
  - `shot-chart.tsx`: Interactive SVG pitch, marker placement, coordinate tracking, shot log
  - `diamond-entry-form.tsx`: Diamond sports batting/fielding card entry
  - `volleyball-entry-form.tsx`: Volleyball set-based card entry
  - `tennis-entry-form.tsx`: Tennis match flight entry
  - `field-descriptors.ts`: Stat field definitions and validation helpers
- `lib/db/entry-page-data.ts`: Server data fetcher including `jerseyNumber`
- `config/school.config.ts`: Sport shapes and entry eligibility
