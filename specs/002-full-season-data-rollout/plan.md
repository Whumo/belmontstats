# Implementation Plan: Full-Season Data Rollout (v2)

**Branch**: `002-full-season-data-rollout` | **Date**: 2026-09-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-full-season-data-rollout/spec.md`

## Summary

Extends the shipped 001 hub with: correct fall/winter/spring team structure
for every sport (including splitting Track into independent indoor/outdoor
teams and adding Rugby), an admin roster-management section (one-at-a-time
+ bulk-paste entry, athlete search/reuse, season/team creation, a
roster-completion dashboard), and three new/changed data pipelines — a
one-time MaxPreps final-score backfill (User Story 5), a
one-time+ongoing MileSplit integration for cross country/track (User
Stories 6 and 8), and a one-time+ongoing SwimCloud integration for swim &
dive (User Stories 9 and 8, including a new diving stat shape). Swim/dive
and cross-country/track move from crew-transcribed PIN entry to
automated weekly sync, with a human correction/gap-fill path once a game
has synced at least once (but no from-scratch entry for never-synced
meets). Wrestling and golf are removed from the app entirely. Technical
approach: extends the same single Next.js (App Router) + Postgres (Drizzle)
+ Vercel stack as 001 — no new services, no new infrastructure providers.

## Technical Context

**Language/Version**: TypeScript 5.9, Node.js 20+ (Next.js 15 App Router runtime) — unchanged from 001

**Primary Dependencies**: Next.js (App Router), Drizzle ORM, `postgres` client, `lucide-react`, Vitest, Playwright — unchanged from 001. No new dependency is required by this feature (Constitution PROC-015 — adding a dependency needs approval; none requested).

**Storage**: PostgreSQL via Supabase — same single database, extended with new tables/columns (see `data-model.md`), not a new datastore.

**Testing**: Vitest (unit/integration, including against a fake `ExternalStatSource`, mirroring 001's fake `ExternalScheduleSource` pattern), Playwright (E2E) — unchanged from 001.

**Target Platform**: Web, Vercel (serverless functions + ISR pages) + Vercel Cron (two new cron jobs alongside the existing `sync-schedule`/`keep-alive`) — unchanged deployment model from 001.

**Project Type**: Web application (single Next.js codebase, no frontend/backend split) — unchanged from 001.

**Performance Goals**: Same as 001 — public pages via ISR, near-instant regardless of DB load. The new admin screens are `force-dynamic` (matching the existing `app/admin/(protected)/games/page.tsx` pattern), not latency-sensitive (single administrator, no concurrent-load scenario).

**Constraints**: Same zero/near-zero-budget envelope as 001 (Supabase free tier, Vercel free tier). New constraint from this feature: scraper politeness — MaxPreps/MileSplit/SwimCloud requests MUST be spaced by a fixed 1-2s delay (FR-048, decided in `/speckit-clarify`) to avoid tripping the already-accepted scraping-ToS risk into an actual site block. MileSplit's per-meet enumeration (dozens of fetches per team, CEO review cross-model tension 3) makes this the first scraper in this codebase where request pacing has a measurable wall-clock cost — historical backfill scripts are expected to take minutes, not seconds, and this is acceptable since they're one-time/on-demand (FR-015), not user-facing.

**Scale/Scope**: Same single-school scale as 001, now covering ~22 season/team combinations (up from ~12), roughly 100+ athletes across the six fall rosters (SC-005), and 3 external scrapers instead of 1. Still a few thousand rows total — no architectural scale change; already assessed as having no genuine N+1/caching/load tradeoffs (`docs/v2/v2-eng-review.md` Section 4).

**Resolved during Phase 0** (see `research.md`):

- Atomic sync-lock + last-successful-sync tracking mechanism (FR-046, FR-038) — resolved (research.md #1): a new `sync_status` table, reusing the `rate_limit_bucket` table's proven "atomic Postgres upsert instead of a second service" pattern from 001.
- SwimCloud/MileSplit scraping technique — resolved (research.md #2): same `fetch` + server-side HTML parsing approach as the (not-yet-implemented) MaxPreps adapter; no headless browser, no new dependency.
- Diving entry-form UI extension — resolved (research.md #3): a third branch on the existing `EventFields` component (trackAndField/swimming/diving), not a new component.
- Real MaxPreps/MileSplit/SwimCloud team-page URL resolution (FR-017, SC-003) — explicitly **not** resolved in this planning phase; carried forward as Slice 3's first implementation task, matching 001's own precedent (`config/school.config.ts`'s `maxPrepsTeamUrl` is still `null` for every sport in the shipped 001 code — URL resolution is implementation-phase research, not a plan-time architectural decision). See `docs/v2/v2-ceo-review.md` Step 0E Hour 4-5. SC-003 was reworded during `/speckit-clarify` round 2 to match FR-017's own timing ("before any historical backfill or ongoing sync can run") rather than "by the end of planning" — this plan's deferral decision is what that reword now correctly reflects, not a contradiction.
- `track_and_field`'s fate on the Track split (FR-002, new FR-049) — resolved (research.md #6, added `/speckit-clarify` round 2): hard-delete via migration, same pattern and same "no real data" confirmation already given for wrestling/golf (FR-039) — bundled into the same Migration 3 wave, not a separate decision.
- SwimCloud historical backfill (FR-033, new User Story 9) — no new architectural decision needed; reuses the same `swimcloud-source.ts` adapter and dedup key (FR-026) as User Story 8's ongoing sync, and the same one-time-script pattern as User Story 5/6's backfills (`research.md` #2 already covers the scraping technique).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Rule | Status | Notes |
| --- | --- | --- |
| SEC-001 SQL Parameterization | ✅ PASS | Drizzle ORM throughout; no raw string-interpolated SQL planned for any new query (roster CRUD, sync-status upserts, stat rollups). |
| SEC-002 Secrets Handling | ✅ PASS | No new secrets introduced. SwimCloud/MileSplit are scraped from public pages (same model as the existing unauthenticated MaxPreps fetch) — no API keys to manage. |
| SEC-003 Auth on Every Route | ✅ PASS | New admin routes (`/admin/rosters`, `/admin/sync`) sit inside the existing `app/admin/(protected)/` layout, which already checks `hasValidAdminSession()` (001, reused per spec.md Assumptions — no new auth mechanism). New cron routes (`/api/cron/sync-swimcloud`, `/api/cron/sync-milesplit`) reuse the existing `CRON_SECRET` bearer-token check from `app/api/cron/sync-schedule/route.ts`. |
| ARCH-001 Service-Layer Boundary | ✅ PASS (design intent) | Roster CRUD, sync-lock acquisition, and stat-sync logic land in `lib/*` service functions; route/page files stay thin, matching the existing `lib/scraper/sync.ts` / `lib/db/*` split. |
| ARCH-002 Audit Trail | ✅ PASS (resolved in Phase 1) | Roster-entry create/edit/remove and Season/Team creation are mutations — `data-model.md` extends `ContributionRecord` usage (or documents why it's exempt) for each. See `data-model.md` ContributionRecord section. |
| ARCH-005/006 Transactions | ✅ PASS | Bulk CSV import commits per-row (FR-021 — a bad row must not block valid ones): each row's own related writes (Athlete + RosterEntry) are one short transaction, satisfying ARCH-005 at the unit of work that's actually "related." The batch as a whole is intentionally not one transaction, which ARCH-005 doesn't require — it only binds writes that are related, and FR-021's per-row independence is the spec's own definition of what counts as related here. Not an exception to the rule; a correctly-scoped application of it. |
| ARCH-007-009 API Versioning | N/A | No published/external-consumer API — unchanged from 001's N/A finding. |
| DEPLOY-001 Non-Root Containers | N/A | Vercel managed serverless — unchanged from 001. |
| DES-001 YAGNI | ✅ PASS | `ExternalStatSource` (FR-035) is justified by two concrete, immediate consumers (SwimCloud, MileSplit adapters) sharing one shape — not speculative generality; mirrors the already-justified `ExternalScheduleSource` precedent. |
| DES-016 DRY (shape consolidation) | ✅ PASS (documented exception) | Diving deliberately does NOT consolidate with the swimming shape (FR-032) despite this codebase's general shape-consolidation convention — a judged score and a time are not the same kind of result. Exception is explicit in spec.md, not silent. |
| TEST-001–005 | ✅ PASS (design intent) | Vitest for `lib/*` business logic (sync-lock, roster search/reuse, stat-shape additions), Playwright for the new critical journeys (admin roster entry end-to-end, a synced-then-edited swim result). |
| QA-001 Quality Gates | ✅ PASS (deferred to CI) | Enforced at commit time during implementation, not a planning-phase gate — unchanged from 001. |

**Verdict (post-Phase 1)**: All gates pass. No Complexity Tracking justification needed — every new table/interface (`sync_status`, `ExternalStatSource`, `gameStatRugby`, `gameStatDiving`) has a concrete, immediate, non-speculative consumer already specified in spec.md.

## Project Structure

### Documentation (this feature)

```text
specs/002-full-season-data-rollout/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md         # Phase 1 output
├── quickstart.md         # Phase 1 output
├── contracts/            # Phase 1 output
│   ├── roster-admin.md
│   ├── sync-status.md
│   └── stat-sync.md
└── tasks.md               # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
# Extends 001's existing single-Next.js-app structure — no new top-level dirs.
app/
├── admin/(protected)/
│   ├── layout.tsx                # MODIFIED — adds nav bar (FR-040, FR-044, FR-045)
│   ├── games/page.tsx            # MODIFIED — StatusPill 7-state update (FR-042), stats_synced gating (FR-036)
│   ├── rosters/
│   │   └── page.tsx              # NEW — roster entry + dashboard + season/team creation (FR-007, 019, 021-023)
│   └── sync/
│       └── page.tsx              # NEW — SwimCloud/MileSplit manual trigger + health banner (FR-030, FR-038)
├── entry/[gameId]/
│   ├── page.tsx                  # MODIFIED — blocks no_data_available for the 4 auto-synced sports (FR-047)
│   ├── entry-form.tsx            # MODIFIED — EVENT_SHAPES gains "diving"
│   ├── event-fields.tsx          # MODIFIED — diving branch (judged score, no time/distance toggle)
│   └── field-descriptors.ts      # MODIFIED — FLAT_SHAPE_FIELDS gains "rugby"
└── api/
    ├── cron/
    │   ├── sync-swimcloud/route.ts   # NEW — weekly cron (FR-029)
    │   └── sync-milesplit/route.ts   # NEW — weekly cron (FR-029)
    └── admin/
        ├── rosters/route.ts          # NEW — roster CRUD + bulk import + search/reuse
        ├── season-teams/route.ts     # NEW — season/team creation (FR-019)
        └── sync/[source]/route.ts    # NEW — manual sync trigger (FR-030)

scripts/
├── seed-season-teams.ts          # NEW — one-time Season/Team seed (~22 combos)
├── backfill-maxpreps.ts          # NEW — User Story 5
├── backfill-milesplit.ts         # NEW — User Story 6
└── backfill-swimcloud.ts         # NEW — User Story 9 (added `/speckit-plan` re-run), reuses lib/scraper/swimcloud-source.ts's adapter and FR-026's dedup key, same one-time-script pattern as the other two backfills

lib/
├── scraper/
│   ├── types.ts               # MODIFIED — adds ExternalStatSource (FR-035)
│   ├── sync.ts                 # MODIFIED — per-row failure isolation + sync-lock (FR-046)
│   ├── sync-lock.ts             # NEW — atomic lock acquisition/release (research.md #1)
│   ├── swimcloud-source.ts      # NEW — implements ExternalStatSource
│   ├── milesplit-source.ts      # NEW — implements ExternalStatSource
│   └── stat-sync.ts             # NEW — attaches synced stats to an existing Game, never creates one (FR-027/028)
├── db/
│   ├── roster-admin.ts          # NEW — roster CRUD, search/reuse, bulk import
│   ├── season-team-admin.ts     # NEW — season/team creation (added `/speckit-plan` re-run, was missing from this tree — tasks.md T033/T034 already targeted this file)
│   ├── stat-shapes.ts           # MODIFIED — adds rugby + diving cases
│   └── entry-page-data.ts       # MODIFIED — FR-047 eligibility check
├── game/
│   ├── effective-status.ts      # MODIFIED — 4 → 7 GameStatus values
│   └── labels.ts                 # MODIFIED — 3 new status labels
├── rollup/index.ts               # MODIFIED — adds rugby + diving summarize cases
└── ai-search/context.ts          # MODIFIED — gate also accepts stats_synced (FR-036)

schema/
├── season.ts                     # MODIFIED — seasonType column (FR-024)
├── game.ts                       # MODIFIED — 3 new game_status enum values (FR-025)
├── sync-status.ts                # NEW — sync-lock + last-success tracking (research.md #1)
├── stats/
│   ├── rugby.ts                  # NEW — gameStatRugby table
│   └── diving.ts                  # NEW — gameStatDiving table
└── migrations/                    # 3 new migrations: enum values (isolated, FR-025), seasonType column, wrestling/golf + track_and_field hard-delete (FR-039, FR-049)

config/
└── school.config.ts               # MODIFIED — Rugby, Track/Outdoor Track split (track_and_field removed, FR-049), Boys Volleyball genders array, wrestling/golf removed

components/
└── status-pill.tsx                # MODIFIED — 3-tier visual differentiation (FR-042)

tests/
├── unit/                          # + sync-lock, roster search/reuse, stat-shape additions
├── integration/                   # + roster admin, sync attach-not-create, effective-status 7-value
└── e2e/                           # + admin roster entry journey, synced-then-edited swim result
```

**Structure Decision**: No new top-level directories or architectural layers except `scripts/` (three one-time backfill scripts plus the seed script — the same shape 001 would have used had it needed one). This feature is additive within 001's existing `app/`/`lib`/`schema`/`config` structure, per spec.md's own "purely additive on top of 001" framing (with the explicit, deliberate exceptions already named in spec.md's Assumptions: wrestling/golf removal, `track_and_field`'s removal on the Track split, and swim/track's crew-entry-to-sync switch). The two new admin routes (`/admin/rosters`, `/admin/sync`) and two new stat shapes (rugby, diving) follow the exact file-per-concern pattern 001 already established — no new pattern is introduced.

## Complexity Tracking

*No violations to justify — see Constitution Check above. Bulk import's per-row transaction boundary (FR-021) is ARCH-005/006-compliant as designed, not an exception requiring justification (corrected during `/speckit-plan` re-run, `/speckit-analyze` finding D1).*
