# Implementation Plan: Site Search & Question Answering

**Branch**: `003-v3-roadmap` | **Date**: 2026-09-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-v3-roadmap/search-architecture/spec.md`

## Summary

Splits "search" into two paths that today are conflated into one slow, inaccurate AI call: (1) a new zero-LLM structured lookup (`searchAthletesAndGames()`, Postgres `ILIKE`) powering instant as-you-type suggestions for athlete/team/game names, and (2) a rebuilt natural-language question-answering path using Gemini function/tool calling (`getAthleteStats`/`getTeamSchedule` tools) instead of `lib/ai-search/context.ts`'s current approach of re-fetching and re-serializing the entire school's dataset into one prompt on every question. A Postgres-backed cache (reusing `lib/auth/rate-limit.ts`'s proven atomic-upsert pattern) holds a compact season-summary fallback for generic questions, invalidated within 1 hour by both write paths (the entry API and the scraper sync cron). One search box on the homepage and `/search` serves both behaviors. Technical approach: extends the existing single Next.js (App Router) + Postgres (Drizzle) + `@google/genai` stack — no new services.

## Technical Context

**Language/Version**: TypeScript 5.9, Node.js 20+ (Next.js 15.5 App Router runtime) — unchanged.

**Primary Dependencies**: Next.js (App Router), Drizzle ORM 0.45, `postgres` client, `@google/genai` 2.21.0 (already installed; its `interactions.create()` call accepts a `tools` parameter — confirmed present in `node_modules/@google/genai/dist/genai.d.ts`), Vitest, Playwright. No new dependency required.

**Storage**: PostgreSQL via Supabase — same database. Adds one new table (`search_cache` or similar, see `data-model.md`) via `npm run db:push`, following the same pattern as the existing `rate_limit_bucket` table.

**Testing**: Vitest (unit tests for `searchAthletesAndGames()`'s empty/zero/single/many-match branches, tool-handler unit tests), Playwright (E2E: type a partial name → suggestion → navigate; ask a full question → answer).

**Target Platform**: Web, Vercel (serverless functions + ISR pages) — unchanged.

**Project Type**: Web application (single Next.js codebase) — unchanged.

**Performance Goals**: Suggestions appear within 300ms of a keystroke (SC-001, resolved in `/speckit-clarify`); at most 5 results shown per query (FR-010).

**Constraints**: Cache staleness bound of 1 hour (SC-004, FR-018, resolved in `/speckit-clarify`) — achievable via synchronous invalidation at both write sites, not a 1-hour TTL used as the primary mechanism (TTL is the fallback ceiling if an invalidation call site is ever missed).

**Scale/Scope**: Same single-school scale (a few hundred athletes/teams/games). One new DB table, one new API route (autocomplete), 3 modified `lib/ai-search/*` files, 2 modified write-path files for cache invalidation.

**Resolved during Phase 0** (see `research.md`):

- Entity matching mechanism — resolved (research.md #1): Gemini tool/function calling, not custom rule-based text parsing (verified feasible against the installed SDK).
- Cache storage mechanism — resolved (research.md #2): Postgres-backed, reusing `rate_limit_bucket`'s atomic-upsert pattern, not in-memory (would not survive Vercel's stateless invocations).
- Cache invalidation coverage — resolved (research.md #3): both write paths (`app/api/entry/[gameId]/route.ts` and `lib/scraper/stat-sync.ts`) call the same invalidation function.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Rule | Status | Notes |
| --- | --- | --- |
| SEC-001 SQL Parameterization | ✅ PASS | Drizzle ORM throughout; `ILIKE` matching uses Drizzle's parameterized `ilike()` operator, no string-interpolated SQL. |
| SEC-002 Secrets Handling | ✅ PASS | No new secrets; reuses the existing `GEMINI_API_KEY`. |
| SEC-003 Auth on Every Route | ✅ PASS | New `/api/search/autocomplete` is public (matches the existing public `/api/search` route — no admin/auth surface touched). |
| ARCH-001 Service-Layer Boundary | ✅ PASS (design intent) | `searchAthletesAndGames()` in `lib/db/search.ts`, tool handlers in `lib/ai-search/tools.ts`, cache logic in `lib/ai-search/cache.ts` — route handlers stay thin (mirrors `app/api/search/route.ts`'s existing thin-handler pattern). |
| ARCH-002 Audit Trail | N/A | No mutation — search and autocomplete are read-only. |
| ARCH-005/006 Transactions | ✅ PASS | Cache invalidation is a single atomic upsert (mirrors `rate-limit.ts`'s `onConflictDoUpdate`), no multi-statement transaction needed. |
| DES-001 YAGNI | ✅ PASS | Embedding-based RAG explicitly rejected (spec Assumptions) — real new infrastructure this data scale doesn't need. Tool calling reuses `searchAthletesAndGames()` directly rather than a second lookup mechanism. |
| DES-016 DRY | ✅ PASS | Tool handlers (`getAthleteStats`/`getTeamSchedule`) call the same `searchAthletesAndGames()` structured search uses — one lookup implementation, two consumers. |
| TEST-001–005 | ✅ PASS (design intent) | Unit tests for structured search branches and tool-handler ambiguous-match behavior; integration test for the cache invalidation round-trip from both write paths. |
| QA-001 Quality Gates | ✅ PASS (deferred to CI) | Unchanged process. |

**Verdict**: All gates pass. No Complexity Tracking justification needed.

## Project Structure

### Documentation (this feature)

```text
specs/003-v3-roadmap/search-architecture/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── structured-search.md
│   ├── autocomplete-api.md
│   └── tool-calling.md
└── tasks.md               # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
lib/
├── db/
│   └── search.ts                      # NEW — searchAthletesAndGames(query), ILIKE, capped at 5
└── ai-search/
    ├── tools.ts                        # NEW — getAthleteStats/getTeamSchedule tool functions,
    │                                    #   call searchAthletesAndGames() directly
    ├── cache.ts                        # NEW — Postgres-backed season-summary cache
    ├── gemini.ts                       # MODIFIED — pass `tools` into interactions.create()
    ├── search.ts                       # MODIFIED — tool-calling round trip replaces the
    │                                    #   full-context-dump orchestration
    └── context.ts                      # MODIFIED — repurposed for the compact fallback
                                         #   summary only, not the full per-question dump

app/
├── api/
│   ├── search/
│   │   ├── route.ts                    # MODIFIED — unchanged shape, now backed by tool-calling
│   │   └── autocomplete/
│   │       └── route.ts                # NEW — structured search endpoint, own rate limit
│   ├── entry/[gameId]/route.ts         # MODIFIED — calls cache invalidation on stat submission
│   └── cron/                            # (existing sync-schedule cron; stat-sync invalidation
│                                        #   is added to lib/scraper/stat-sync.ts, not a new route)
└── (public)/
    ├── page.tsx                         # MODIFIED — homepage search box wired to autocomplete
    └── search/
        ├── page.tsx                     # MODIFIED — dual-behavior search
        └── search-form.tsx              # MODIFIED — suggestions dropdown + full-question submit

lib/
└── scraper/
    └── stat-sync.ts                     # MODIFIED — calls cache invalidation after each sync write

lib/auth/
└── rate-limit.ts                        # UNCHANGED — reused as-is for the new autocomplete
                                          #   endpoint's own lighter-weight rate limit rule

schema/
└── search-cache.ts                      # NEW — season-summary cache table

tests/
├── unit/                                # + search.test.ts, tools.test.ts, cache.test.ts
├── integration/                         # + autocomplete rate limit, cache invalidation
│                                        #   from both write paths
└── e2e/                                  # + suggestion journey, full-question journey
```

**Structure Decision**: Additive within the existing `lib/ai-search/`, `lib/db/`, `app/api/search/` structure. Worktree/lane sequencing (per the source eng review): Lane A (structured search + autocomplete, `lib/db/search.ts` + `app/api/search/autocomplete/`) has no dependency and can start immediately; Lane B (tool-calling rewrite) depends on Lane A since tool handlers call `searchAthletesAndGames()` directly; Lane C (homepage/`/search` UI wiring) depends on both A and B.

## Complexity Tracking

*No violations to justify — see Constitution Check above.*
