# Implementation Plan: Class/Graduation-Year & Alumni Model

**Branch**: `003-v3-roadmap` | **Date**: 2026-09-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-v3-roadmap/class-year-alumni-model/spec.md`

## Summary

Adds a `classYear` (graduation year) attribute to `Athlete`, alongside the existing `grade` column (additive, not a replacement). Grade is computed live at read time from `classYear` and today's date, with an August 1 rollover boundary; athletes past their graduation year are treated as alumni. A one-time migration infers `classYear` for every existing athlete from their currently-stored `grade`, assumed to reflect the 2025-26 school year. The athlete-dedup match query used by roster entry is rekeyed from `grade` (which drifts every year) to `classYear` (stable). A new query surfaces every alumnus's full team/season history, grouped by sport, as the data layer the `design-overhaul` sub-feature's public Alumni page (User Story 5) consumes. Technical approach: extends the existing single Next.js (App Router) + Postgres (Drizzle) + Vercel stack — no new services, no new infrastructure.

## Technical Context

**Language/Version**: TypeScript 5.9, Node.js 20+ (Next.js 15.5 App Router runtime) — unchanged from 001/002.

**Primary Dependencies**: Next.js (App Router), Drizzle ORM 0.45, `postgres` client, Vitest, Playwright — unchanged. No new dependency required (Constitution PROC-015 — none requested).

**Storage**: PostgreSQL via Supabase — same single database. Adds one nullable column (`athlete.class_year`) via `drizzle-kit push` (this project has no generated migration files under `schema/migrations/` — schema changes are diff-based, per `schema/index.ts`'s own comment on why retired tables stay exported).

**Testing**: Vitest (unit tests for `computeGrade()`'s pure logic — all branches from the spec's Edge Cases; integration tests for `roster-admin.ts`/`backfill-review.ts` changes), Playwright (E2E: enter a classYear on the roster add form, see the computed grade).

**Target Platform**: Web, Vercel (serverless functions + ISR pages) — unchanged.

**Project Type**: Web application (single Next.js codebase) — unchanged.

**Performance Goals**: N/A beyond existing page budgets — grade computation is a pure in-memory function call (no query), applied to already-fetched rows.

**Constraints**: Rollover boundary is a fixed calendar constant (August 1, resolved in `/speckit-clarify`), not derived from `Season.startDate` — avoids a second source of truth for the cutoff.

**Scale/Scope**: Same single-school scale as 001/002 (a few hundred athletes). One new nullable column, one new pure function, edits to 2 existing service files (`roster-admin.ts`, `backfill-review.ts`) and their admin UI forms, one new query function, one one-time migration script.

**Resolved during Phase 0** (see `research.md`):

- Live-computed grade vs. a scheduled job — resolved (research.md #1): compute at read time, no cron.
- Migration inference basis — resolved via `/speckit-clarify`: every existing athlete's `grade` is assumed to reflect the 2025-26 school year; `classYear` is back-calculated from that.
- Dedup query rekey mechanics — resolved (research.md #2): `roster-admin.ts`'s `searchAthlete()` moves from exact `(name, grade)` match to exact `(name, classYear)` match.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Rule | Status | Notes |
| --- | --- | --- |
| SEC-001 SQL Parameterization | ✅ PASS | Drizzle ORM throughout; `computeGrade()` is pure TypeScript, no SQL. |
| SEC-002 Secrets Handling | ✅ PASS | No new secrets. |
| SEC-003 Auth on Every Route | ✅ PASS | All changed surfaces (`roster-admin.ts`, `backfill-review.ts`, their UI forms) already sit inside `app/admin/(protected)/`, gated by the existing `hasValidAdminSession()` check — no new route added. |
| ARCH-001 Service-Layer Boundary | ✅ PASS (design intent) | `computeGrade()` and validation live in `lib/athlete/grade.ts` and `lib/db/roster-admin.ts`; route/page files stay thin. |
| ARCH-002 Audit Trail | ✅ PASS | Reuses the existing `contributionRecord` write already present in `createRosterEntry()`/`editRosterEntry()` (both already log "create"/"edit" with actor="admin", resource, timestamp) — `classYear` is just one more field on the same audited write, no new audit path needed. |
| ARCH-005/006 Transactions | ✅ PASS | `classYear` writes ride inside the same transaction as the existing roster-entry create/edit (`db.transaction` in `roster-admin.ts`) — no new transaction boundary. |
| DES-001 YAGNI | ✅ PASS | No admin-dashboard alumni toggle is built here (Outside Voice Finding 1, spec Assumptions) — only the query capability Story 5's alumni page (a separate, already-accepted sub-feature) will call. Not speculative: it has a named, already-planned consumer. |
| DES-016 DRY | ✅ PASS | `validateClassYear()` mirrors the existing `validateGrade()` pattern (`roster-admin.ts:35`) exactly rather than inventing a second validation convention. |
| TEST-001–005 | ✅ PASS (design intent) | Unit tests for `computeGrade()`'s 5 branches (spec Edge Cases); integration tests for the rekeyed dedup query and the migration script. |
| QA-001 Quality Gates | ✅ PASS (deferred to CI) | Enforced at commit time, unchanged process. |

**Verdict**: All gates pass. No Complexity Tracking justification needed.

## Project Structure

### Documentation (this feature)

```text
specs/003-v3-roadmap/class-year-alumni-model/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md         # Phase 1 output
├── quickstart.md         # Phase 1 output
├── contracts/
│   ├── roster-admin.md
│   ├── backfill-review.md
│   └── alumni-query.md
└── tasks.md               # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
# Extends the existing single-Next.js-app structure — no new top-level dirs.
schema/
└── athlete.ts                     # MODIFIED — adds nullable classYear column

lib/
├── athlete/
│   └── grade.ts                   # NEW — computeGrade(classYear, asOfDate), Aug 1 rollover
└── db/
    ├── roster-admin.ts            # MODIFIED — createRosterEntry/editRosterEntry accept classYear;
    │                               #   validateClassYear(); searchAthlete() rekeyed to classYear
    └── backfill-review.ts         # MODIFIED — resolvePendingAthlete() collects classYear
    └── alumni.ts                  # NEW — getAlumniBySport(): every classYear-past athlete,
                                    #   team/season history grouped by sport (consumed by
                                    #   design-overhaul's Alumni page, not built here)

app/admin/(protected)/
├── rosters/
│   ├── add-roster-entry-form.tsx  # MODIFIED — classYear input, live grade preview,
│   │                               #   grade field hidden once classYear is set
│   └── roster-entry-row.tsx       # MODIFIED — same, for the edit path
└── backfill-review/
    └── backfill-review-list.tsx   # MODIFIED — classYear input on athlete-creation resolution

scripts/
└── backfill-class-year.ts         # NEW — one-time migration: infer classYear from
                                    #   existing grade, assuming grade reflects 2025-26

tests/
├── unit/                          # + grade.test.ts (5 branches incl. Aug 1 boundary)
├── integration/                   # + roster-admin classYear paths, backfill-review classYear
└── e2e/                           # + admin enters classYear, sees computed grade
```

**Structure Decision**: Purely additive within the existing `app/admin/(protected)/`, `lib/`, `schema/` structure — no new route, no new top-level directory except the single migration script under the existing `scripts/` convention (matching 002's `backfill-maxpreps.ts` precedent). No parallelization opportunity: schema → `computeGrade()` → service layer → admin UI is a strict dependency chain, all touching a small, overlapping file set (per the source eng review's own Worktree Parallelization Strategy finding).

## Complexity Tracking

*No violations to justify — see Constitution Check above.*
