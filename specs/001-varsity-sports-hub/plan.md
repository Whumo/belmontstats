# Implementation Plan: Varsity Sports Hub (v1)

**Branch**: `main` (spec directory: `001-varsity-sports-hub`) | **Date**: 2026-09-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-varsity-sports-hub/spec.md`

## Summary

A public stats hub for Belmont High School's varsity sports (every sport
except football/basketball, plus track/cross-country). Fans browse
schedules and box scores with no login; a volunteer stats crew transcribes
paper stat sheets into a PIN-protected entry form after each game; athletes
get a season stat-rollup page for college recruiting; a natural-language
search answers questions about the public data; a shareable box-score card
supports organic distribution. Technical approach: a single Next.js (App
Router) application per school deployment, Postgres (Supabase) via Drizzle
ORM, hosted on Vercel, with schedules/results synced from an external
sports-data source and search powered by Gemini Flash with direct
context injection (no RAG pipeline — unneeded at this data scale).

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js 20+ (Next.js 15 App Router runtime)

**Primary Dependencies**: Next.js (App Router), Drizzle ORM, Supabase JS client, Gemini API client (`@google/genai`), Vitest, Playwright

**Storage**: PostgreSQL via Supabase (single database per school deployment)

**Testing**: Vitest (unit/integration), Playwright (E2E)

**Target Platform**: Web, deployed on Vercel (serverless functions + static/ISR pages); one deployment per school

**Project Type**: Web application (single Next.js codebase — no separate frontend/backend split, since App Router colocates server and client code)

**Performance Goals**: Public pages served via ISR (cached, on-demand revalidation) so typical page loads are near-instant regardless of database load; AI search responses return within a few seconds (bounded by Gemini Flash's typical latency, not a hard real-time requirement)

**Constraints**: Zero/near-zero budget — must stay within Supabase free tier (500MB DB, pauses after 1 week inactivity — mitigated by a scheduled keep-alive ping), Vercel free tier, and Gemini Flash's free tier (1,500 requests/day, protected by per-visitor rate limiting); solo maintainer, no dedicated ops team

**Scale/Scope**: Single school, ~10-15 teams (once football/basketball are excluded), ~15-20 games per team per season — a few hundred to low thousands of rows total; traffic in the tens to low hundreds of concurrent visitors at peak (game night)

**Resolved during Phase 0** (see `research.md`):

- Admin-route authentication mechanism — resolved (research.md #1): single
  admin secret + httpOnly session cookie, checked at layout and route level.
- Audit-trail field completeness (constitution ARCH-002) — resolved
  (research.md #2): ContributionRecord extended with action, resource, and
  IP address alongside the existing contributor name and timestamp.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Rule                            | Status                          | Notes                                                                                                                                                                                                                                                                                                                   |
| ------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-001 SQL Parameterization    | ✅ PASS                         | Drizzle ORM generates parameterized queries by default; no raw string-interpolated SQL planned.                                                                                                                                                                                                                         |
| SEC-002 Secrets Handling        | ✅ PASS                         | Supabase connection string, Gemini API key, admin secret all via environment variables, `.env` gitignored.                                                                                                                                                                                                              |
| SEC-003 Auth on Every Route     | ✅ PASS (resolved in Phase 0)   | Public routes intentionally have no auth (by design — FR-001/002/003). Entry-form routes are protected by per-game PIN. Admin routes: resolved via research.md #1 — single admin secret, httpOnly session cookie, checked at both the `/admin` layout and each route handler/server action (`contracts/admin-auth.md`). |
| ARCH-001 Service-Layer Boundary | ✅ PASS (design intent)         | Route handlers/server actions will call service functions (`lib/*`); no business logic in route handlers, per Project Structure below.                                                                                                                                                                                  |
| ARCH-002 Audit Trail            | ✅ PASS (resolved in Phase 0/1) | Resolved via research.md #2 and `data-model.md` ContributionRecord: actor (contributor_name), action, resource, IP, and timestamp all captured on every box-score mutation and every admin PIN-revocation action. No user-facing behavior change, so spec.md was not reopened.                                          |
| ARCH-005/006 Transactions       | ✅ PASS                         | Box-score writes wrapped in a single, short DB transaction (per eng-review decision); no external calls (Gemini, scraper) occur inside it.                                                                                                                                                                              |
| ARCH-007-009 API Versioning     | N/A                             | No published/external-consumer API exists — all routes are internal to this one application's own frontend. Documented as N/A rather than skipped silently.                                                                                                                                                             |
| DEPLOY-001 Non-Root Containers  | N/A                             | Vercel is a managed serverless platform; this project does not build or run its own containers.                                                                                                                                                                                                                         |
| DES-001 YAGNI                   | ✅ PASS                         | Shared stat-aggregation interface (data-model below) is a thin read-side contract over correctly-typed per-sport tables, not speculative generality — already litigated across three prior review sessions.                                                                                                             |
| TEST-001–005                    | ✅ PASS (design intent)         | Vitest for business logic/unit tests, Playwright for the critical E2E journey (crew submits → fan views → rollup updates), per Phase 1 test planning during `/speckit-tasks`.                                                                                                                                           |
| QA-001 Quality Gates            | ✅ PASS (deferred to CI)        | Enforced at commit time during implementation, not a planning-phase gate.                                                                                                                                                                                                                                               |

**Verdict (post-Phase 1)**: All gates pass. The 2 gates open before Phase 0
(SEC-003 admin auth, ARCH-002 audit-trail completeness) are now resolved —
see `research.md` #1/#2, `data-model.md` (ContributionRecord, AdminSession),
and `contracts/admin-auth.md`. No Complexity Tracking justification was
needed for either, since low-cost resolutions existed for both.

## Project Structure

### Documentation (this feature)

```text
specs/001-varsity-sports-hub/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
# Option: Single Next.js application (App Router colocates server + client)
app/
├── (public)/
│   ├── page.tsx                 # Home — today's games across all sports
│   ├── team/[teamId]/page.tsx   # Team schedule/roster
│   ├── box-score/[gameId]/page.tsx
│   ├── athlete/[athleteId]/page.tsx
│   └── search/page.tsx          # AI search UI
├── entry/[gameId]/page.tsx      # PIN-gated stats-crew entry/edit form
├── admin/
│   ├── page.tsx                 # Login (admin secret)
│   └── games/page.tsx           # Games-by-status + PIN revocation
└── api/
    ├── entry/[gameId]/route.ts  # Box-score submit/edit (server action alt.)
    ├── search/route.ts          # AI search endpoint
    └── admin/games/[gameId]/route.ts  # PIN revoke/reissue

lib/
├── db/                # Drizzle schema + query helpers
├── auth/              # PIN validation, rate limiting, admin-secret check
├── rollup/            # Shared per-sport stat-aggregation interface
├── share-card/        # Box-score image generation
├── ai-search/         # Gemini Flash context-injection + rate limiting
├── scraper/           # External schedule/result sync job
└── errors/            # Shared error classes + rescue helpers

config/
└── school.config.ts   # Per-deployment branding/sports/teams config

schema/
└── migrations/        # Drizzle migration files

tests/
├── unit/              # lib/* pure-logic tests (Vitest)
├── integration/       # DB-backed service tests (Vitest)
└── e2e/               # Critical journeys (Playwright)
```

**Structure Decision**: Single Next.js application (not a frontend/backend
split) — App Router's route handlers and server actions live alongside the
pages that use them, matching this project's single-deployable-per-school
architecture (Approach C from the CEO review). `lib/` holds all business
logic per ARCH-001 (service-layer boundary); route/page files stay thin.

## Complexity Tracking

_No unjustified violations — both Constitution Check gates (SEC-003, ARCH-002) are resolved in Phase 0 research, not worked around._
