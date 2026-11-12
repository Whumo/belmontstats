# Design System: Varsity Sports Hub v2 (Full-Season Data Rollout)

Extends `docs/v1/v1-design.md` — every token, typeface, spacing rule, and
component in that document carries forward unchanged. This document only
covers what spec 002 adds: new admin screens, new game-status states, and
the diving box-score section. Do not duplicate v1 content here; if v1's
values ever change, this doc inherits the change rather than forking it.

Source: `specs/002-full-season-data-rollout/spec.md`, decided during
`/plan-design-review` (2026-09-10).

## What already exists (reused, not reinvented)

- Card shell (`rounded-2xl border-gray-100 bg-white p-6 shadow-sm`) — the
  one container every new v2 screen reuses (FR-043).
- `FlatAthleteFields` grid pattern (`app/entry/[gameId]/flat-athlete-fields.tsx`)
  — Rugby's tries/conversions/penalty-goals form is a new `FieldDescriptor`
  entry, zero new UI component.
- Status-grouped-list layout from the existing admin games page
  (`app/admin/(protected)/games/page.tsx`) — reused for the roster-
  completion dashboard's "Needs a roster" / "Started" grouping.
- Inline button-state convention from `RevokePinButton` /
  `EditGameButton` — reused for the sync-now buttons (FR-030).
- Native `<dialog>` + focus-management rigor from `EditGameButton` —
  reused as the accessibility bar for the new mobile hamburger menu
  (FR-045).
- Amber accent token, used exactly as v1 documents it (small accent, not
  a large surface) — the sync-health banner and suggestion-card border.

## NOT in scope (considered, explicitly deferred)

- **Roster-entry progress/team-switch shortcuts** (Pass 3) — named as a
  real repetitive-task-fatigue risk, declined; SC-005/SC-008's speed
  requirements are judged sufficient without added journey design.
- **Retrofitting v1 pages to the new two-layout (FR-044) responsive
  policy** — FR-044 governs only the new v2 screens; already-shipped v1
  pages keep their existing mobile-first reflow approach unless a future
  pass revisits them.
- **Sync-history log page** — considered as an alternative to inline
  sync-button state (Pass 2), not selected; no audit-trail UI for past
  sync runs exists yet beyond the health-alert banner.

## Admin navigation (new)

`app/admin/(protected)/layout.tsx` gains a persistent nav bar in the
existing navy header, replacing the logo-only header. Three links —
Games, Rosters, Sync — uppercase, wide-tracked, Graduate font, matching
`site-header.tsx`'s public-site nav convention. Active link gets a maroon
underline. See FR-040.

Reaching the admin section itself is unchanged (`/admin/login` → session
cookie, URL/bookmark-based) — this nav only governs movement _between_
admin subpages, now that this feature raises the section from 1 screen to 5.

## Admin routes (new)

Per FR-041, the 4 new admin capabilities resolve to 2 routes, not 4:

- **`/admin/rosters`** — per-team roster entry (one-at-a-time + bulk
  paste, toggled), the roster-completion dashboard as a summary section
  at the top of the page, and season/team creation as an "add a team"
  action within it.
- **`/admin/sync`** — SwimCloud/MileSplit manual-trigger controls and the
  sync-health alert banner.

Both reuse the existing card shell and status-grouped-list layout
(`app/admin/(protected)/games/page.tsx`) — no new visual language for
this feature's admin surface (FR-043).

## Roster entry (`/admin/rosters`)

**One-at-a-time vs. bulk paste**: a segmented toggle, both first-class,
neither buried as "advanced."

**Search/reuse suggestion** (FR-022): once the name field loses focus (or
a short debounce) and grade is filled, a suggestion card appears above
the form if an exact name+grade match exists elsewhere in the system.
Visually distinct from a normal card (soft amber-tinted accent, small
icon) so it reads as an interruption worth noticing, not routine content.
Two actions: "Use existing" (immediately adds the athlete, clears the
form, no extra submit step) and "Create new instead" (dismisses the card,
normal submit proceeds).

**Bulk paste result list** (FR-021): after submit, every pasted line is
echoed back as a result row with a per-line outcome — a success mark
("Added") or a failure mark with the specific reason ("Grade must be
9-12", "Missing comma"). Never a bare summary count. Lets an admin
identify and re-paste only the failed lines.

**Season/Team creation** (FR-019, FR-020): a small "add a team" action
within the roster screen, scoped to sports/genders already in
`config/school.config.ts`. On success, a confirmation message appears
inline on the creation form itself (e.g. "Girls Soccer — Fall 2026
created and live") — the admin stays on the form, no redirect, so they
can create another Team immediately.

**Roster-completion dashboard** (FR-023): teams grouped under two
headers, "Needs a roster" and "Started," each team shown as a small
status-pill-style row with an athlete count (maroon rounded-full mono
uppercase, matching `StatusPill`'s existing visual language). Zero-remaining-teams
state shows positive confirmation copy ("All teams have rosters —
nothing needs attention"), not an empty table — decided in CEO review
Section 11A, carried forward here as the visual spec.

## Sync controls (`/admin/sync`)

**Manual trigger buttons** (FR-030): one control each for SwimCloud and
MileSplit, never combined. Inline state per button, mirroring the
existing `RevokePinButton`/`EditGameButton` convention (no toast, no
modal): "Syncing..." + disabled while running; on success, a transient
"Synced — N results updated" message with a timestamp beside the button;
on failure, an inline message with the specific reason.

**Sync-health alert** (FR-038): a persistent, amber-accented warning
banner at the top of `/admin/sync` (not the whole admin section) when a
source hasn't synced successfully in 2+ weeks — names the source and
last-success date (e.g. "SwimCloud sync hasn't succeeded since Aug 12").
Stays visible until a sync succeeds again. Uses v1's amber token exactly
as documented — a small accent, never a large surface.

**MaxPreps manual trigger** (added Phase 8, founder-reported gap
2026-09-11, not part of this review's original scope): a third control
alongside SwimCloud/MileSplit, same inline-state convention. Unlike
those two, it isn't lock-guarded (`sync_status` was always scoped to
just the two zero-fallback pipelines) — MaxPreps's schedule sync is
already idempotent/per-row-failure-isolated, so a manual trigger racing
the 6-hourly cron just does some redundant work, not anything unsafe.

## Backfill review (`/admin/backfill-review`, new — Phase 12, 2026-09-14)

Not part of this review's original scope — added after Gate 4's first
real MileSplit backfill run found the 2025-26 historical teams have no
roster at all (roster entry was always scoped to current teams only),
so every reported athlete name came back unmatched. Founder decision:
hold each in a review queue rather than silently drop the data or
auto-create athletes with no human review.

**Layout**: a flat list, one row per (team, athlete name) group — name,
sport/gender label, result count, and the distinct event names involved,
so an admin can sanity-check before committing (e.g. "3 results, 5000
Meter Run" reads as plausible; something wildly inconsistent stands out
before creating a real record). Each row has a grade `<select>` (9-12,
same range as one-at-a-time roster entry) plus two actions: "Create &
attach" (creates the Athlete + RosterEntry, attaches every pending
result, removes the row) and "Ignore" (removes the row, no record
created). No bulk/select-all action — deliberately one-at-a-time, matching
the "confirm before creating" intent the founder asked for; batch actions
can be revisited if the per-name volume turns out to make that painful in
practice (same "revisit if real usage shows fatigue" framing as the
roster-entry-progress-feedback item already deferred below).

## Status pill (updated)

`StatusPill` (`components/status-pill.tsx`) goes from 4 states to 7, and
from one undifferentiated maroon pill to three visual tiers (FR-042):

| Tier            | States                                  | Treatment                 |
| --------------- | --------------------------------------- | ------------------------- |
| Action-relevant | `awaiting_stats`, `corrected`           | Maroon fill (unchanged)   |
| Informational   | `final_score_only`, `no_data_available` | Neutral gray-outline pill |
| Automated       | `stats_synced`                          | Navy-fill pill            |

Existing states not listed (`scheduled`, `stats_submitted`) keep their
current treatment. The tiering exists so a status-grouped list (e.g. the
admin games page) can be scanned by pattern, not by reading every pill's
text — doubling the state count without this would fail the "users scan,
they don't read" principle.

## Box score: diving section (new)

Per FR-037, a swim & dive game's box score renders swimming (existing
per-event shape) and diving (new judged-score shape, FR-032) as two
independent sections on the same page — no merged/composite layout.
Each section follows the existing box-score card and mono/maroon
number-emphasis treatment from v1.

## Responsive Strategy (system-wide policy, FR-044)

v1 used a single mobile-first layout that reflows at breakpoints (e.g.
card grids collapse to one column below `md`). Per founder direction
during this review, every new v2 screen instead ships **two distinct
optimized layouts** — not just a reflow of the same structure. This
applies to the admin nav bar and both new admin routes; it does not
retroactively change any already-shipped v1 page.

**Admin nav bar** (FR-040):

- Desktop/tablet: full horizontal nav (Games, Rosters, Sync) inline in
  the navy header, as specified above.
- Mobile: collapses to a hamburger menu that opens a full-width dropdown
  with the same three links stacked, each a 44px+ tap target. The logo
  stays visible; the link row does not.

**`/admin/rosters`**:

- Desktop/tablet: two-column layout — the one-at-a-time/bulk-paste form
  on the left, the search/reuse suggestion card (when present) as a side
  panel to its right rather than stacked above; the roster-completion
  dashboard renders as a 2-column team-pill grid below.
- Mobile: single column throughout. The one-at-a-time/bulk-paste toggle
  becomes two full-width stacked tab buttons (not a small inline
  segmented control) so they stay easy to hit one-handed. The
  suggestion card renders full-width above the form (not a side panel —
  there's no side). The completion dashboard's team pills stack
  single-column, one per row.

**`/admin/sync`**:

- Desktop/tablet: SwimCloud and MileSplit controls render as two cards
  side by side.
- Mobile: the two cards stack full-width. The sync-health banner (when
  present) spans full width in both layouts — it's already a single
  message, nothing to re-lay-out.

**Box score diving section** (FR-037): already single-column-stacks-on-
mobile per v1's existing card-grid convention — no change needed, this
FR-044 policy applies to the _new_ v2 screens listed above, not a
retrofit of v1's page-by-page treatments.

## Accessibility: contrast verification required

v1-design.md requires contrast verification before reusing an accent
color in a new context (it calls this out explicitly for the boys/girls
badges). The same diligence applies to two new pairings introduced here,
neither of which is automatically cleared just because the underlying
tokens are already in the v1 palette:

- The new gray-outline `StatusPill` tier (text + border on white).
- The amber-accented sync-health banner and search/reuse suggestion card
  (amber used as a background/border accent with body text nearby, not
  the small-label use v1 verified).

Implementer MUST verify both clear WCAG AA (4.5:1) for body text before
shipping — do not assume prior clearance carries over to a new pairing.

## Implementation Tasks

Synthesized from this review's findings. Each task derives from a specific
finding above. Run with Claude Code or Codex; checkbox as you ship.

- [ ] **T1 (P1, human: ~1-2h / CC: ~20min)** — admin nav — Add persistent nav bar (desktop horizontal / mobile hamburger with focus-trap + Escape) to `app/admin/(protected)/layout.tsx`
  - Surfaced by: Pass 1 issue 1, Pass 6 issue 2 — FR-040, FR-044, FR-045
  - Files: `app/admin/(protected)/layout.tsx`
  - Verify: manual keyboard-only pass (Tab into menu, Escape closes, focus returns to toggle); resize to `md` breakpoint to confirm hamburger swap
- [ ] **T2 (P1, human: ~1 day / CC: ~2-3h)** — admin — Build `/admin/rosters` route: one-at-a-time/bulk-paste toggle, live search/reuse suggestion card, bulk-import per-line result list, season/team creation with inline success message, clickable roster-completion dashboard pills, two-layout responsive spec
  - Surfaced by: Pass 1 issue 2, Pass 2 issues 2/4, Pass 7 issue 1 — FR-007, FR-019, FR-020, FR-021, FR-022, FR-023, FR-041, FR-044
  - Files: `app/admin/(protected)/rosters/page.tsx` (new), reuses `FlatAthleteFields`-style form patterns
  - Verify: paste a multi-line roster with one malformed line, confirm valid lines commit + malformed line reported individually; add an athlete matching an existing record, confirm suggestion card + one-click reuse
- [ ] **T3 (P1, human: ~4-6h / CC: ~1h)** — admin — Build `/admin/sync` route: SwimCloud/MileSplit manual-trigger buttons with inline loading/success/failure state, sync-health warning banner
  - Surfaced by: Pass 2 issues 3/6 — FR-030, FR-038, FR-041, FR-044
  - Files: `app/admin/(protected)/sync/page.tsx` (new)
  - Verify: trigger a manual sync against a fake/failing source, confirm inline "Syncing..." → error message; simulate 2+ week gap, confirm banner appears
- [x] **T4 (P2, human: ~1h / CC: ~15min)** — components — Add 3-tier visual differentiation to `StatusPill` (maroon / gray-outline / navy) for the 7 `game_status` values
  - Surfaced by: Pass 2 issue 5 — FR-042
  - Files: `components/status-pill.tsx`, tier-mapping logic split into `lib/game/status-pill-tier.ts` (this project has no JSX-transform configured for its Vite-based test runner, so the testable unit had to be a plain `.ts` module, not the `.tsx` component itself — avoided adding `@vitejs/plugin-react` just to test a className lookup)
  - Verify: DONE (Phase 12, 2026-09-14) — seeded one real game per status on a live team page and confirmed live via the dev server: 4 maroon (Not played yet / Stats pending / Stats recorded / Stats recorded (corrected)), 2 gray-outline (Final score / No data available), 1 navy (Auto-synced); `tests/unit/status-pill.test.ts` covers the mapping
- [x] **T5 (P2, human: ~30min / CC: ~10min)** — accessibility — Verify WCAG AA contrast for the new gray-outline pill (text/border) and amber-accented banner/suggestion-card pairings
  - Surfaced by: Pass 6 issue 2
  - Files: `components/status-pill.tsx`, new `/admin/rosters` and `/admin/sync` components
  - Verify: DONE (Phase 12, 2026-09-14) — computed WCAG contrast ratios: gray-outline pill (Tailwind `text-gray-700` on white) ≈10.3:1; amber banner/suggestion-card (`text-amber-900` on `bg-amber-50`) ≈8.7:1. Both comfortably clear the 4.5:1 AA minimum for body text.

_No new tasks from Pass 3 (declined — tracked as TODOS.md item instead), Pass 4 (constraint only, no separate build task), Pass 5 (doc-only, this file is the output)._

## Deferred (named, not designed)

- **Roster-entry session fatigue**: entering ~100+ athletes across 6 fall
  teams in one sitting gets no progress feedback or team-switch shortcut.
  Named as a real risk during `/plan-design-review` (2026-09-10) and
  explicitly declined — the speed requirements (SC-005, SC-008) are
  judged sufficient on their own. Revisit if real usage shows this is
  painful in practice.
