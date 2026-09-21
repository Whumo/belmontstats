# Implementation Plan: Admin Panel UX Improvements

**Branch**: `003-v3-roadmap` | **Date**: 2026-09-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-v3-roadmap/admin-panel-ux/spec.md`

## Summary

Adds a per-game edit panel (native `<dialog>`, matching `EditGameButton`'s and `AdminNav`'s existing focus-trap precedent) to the admin games list, with PIN status shown directly on each row and two visually distinct actions: Regenerate (safe primary, reuses the existing `revokeAndReissuePin()`) and a new true Revoke-without-reissue (dangerous, confirmation-gated, a genuinely new capability that can leave a game without a valid PIN). Adds manual new-game creation (same dedup key MaxPreps backfill already established: `team, date, opponent`). Adds a visible, distinctly-styled logout action to `AdminNav` (the `destroyAdminSession()` function already exists in `lib/auth/admin-session.ts`; only the UI/route are missing) and a session-aware "Admin" link on the public `SiteHeader`, implemented as a client-side fetch to avoid forcing the ISR-cached public pages to `force-dynamic`. Adds confidence-based grouping ("looks fine"/"needs review") to backfill review's pending-athlete list, with grade inferred from a matching current roster entry where possible, and a bulk "Add All" action. Every mutation in this feature writes a `contributionRecord` audit entry (ARCH-002, resolved in `/speckit-clarify`), reusing the existing pattern `roster-admin.ts`/`admin-games.ts` already establish rather than inventing a new logging mechanism. Technical approach: extends the existing single Next.js (App Router) + Postgres stack — no new services.

## Technical Context

**Language/Version**: TypeScript 5.9, Node.js 20+ (Next.js 15.5 App Router runtime) — unchanged.

**Primary Dependencies**: Next.js (App Router), Drizzle ORM 0.45, `lucide-react` — unchanged. No new dependency required.

**Storage**: PostgreSQL via Supabase — same database. Adds one new value to the existing `contribution_action` enum (`schema/contribution-record.ts`) via `npm run db:push`; no new table.

**Testing**: Vitest (unit tests for the grade-inference logic, dedup-key duplicate detection), integration tests (edit panel save round-trip, PIN revoke confirmation gate, bulk approval partial-failure reporting), Playwright (E2E: edit a game, revoke a PIN with confirmation, create a new game, log out, bulk-approve a backfill batch).

**Target Platform**: Web, Vercel (serverless functions, `force-dynamic` admin pages per the existing `app/admin/(protected)/games/page.tsx` convention) — unchanged. The new session-status check is a lightweight client-side fetch from the otherwise-static `SiteHeader`, not a new `force-dynamic` page.

**Project Type**: Web application (single Next.js codebase) — unchanged.

**Performance Goals**: N/A beyond existing admin-page budgets (single administrator, no concurrent-load scenario, matches 002's existing finding).

**Constraints**: "Add All" has no maximum batch size (resolved in `/speckit-clarify`) — per-row partial-failure reporting must scale to however large a single historical-backfill "looks fine" group turns out to be, reusing the existing bulk-CSV-roster-import per-row-outcome precedent (`bulkImportRoster()` in `roster-admin.ts`, already returns a `BulkImportLine[]` with per-line `"added"|"failed"` status — the exact shape to reuse, not invent).

**Scale/Scope**: Same single-school scale. One modified admin page (games list), one new edit-panel component, one new-game-creation component, one modified nav component, one new session-status API route, modified backfill-review list + service, one new enum value.

**Resolved during Phase 0** (see `research.md`):

- PIN revoke-without-reissue's audit action name — resolved (research.md #1): new `pin_revoke` enum value, distinct from the existing `"revoke"` value (which — confusingly, but already shipped — actually means regenerate/reissue).
- Bulk approval's audit trail — resolved (research.md #2): reuses `createRosterEntry()`'s existing per-row `"create"` audit write, called once per approved athlete — no new bulk-specific audit action needed.
- Session-status check mechanism — resolved (research.md #3): a new lightweight `/api/admin/session-status` route + client component, not a server-side `SiteHeader` check (would force the whole public site to `force-dynamic`, verified against `revalidate` exports on 4 public pages).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Rule | Status | Notes |
| --- | --- | --- |
| SEC-001 SQL Parameterization | ✅ PASS | Drizzle ORM throughout. |
| SEC-002 Secrets Handling | ✅ PASS | No new secrets; reuses existing `ADMIN_SECRET`. |
| SEC-003 Auth on Every Route | ✅ PASS | New routes (`/api/admin/games/[gameId]` edit, `/api/admin/games` create, `/api/admin/backfill-review/add-all`) sit inside the existing `app/admin/(protected)/` auth model; the new `/api/admin/session-status` route is intentionally public (it only *reports* session validity, doesn't gate anything itself — the actual admin pages remain protected by the existing layout check). |
| ARCH-001 Service-Layer Boundary | ✅ PASS (design intent) | Edit/create/revoke logic extends `lib/db/admin-games.ts`; bulk-approval grouping/inference logic lives in `lib/db/backfill-review.ts`. Route/page files stay thin. |
| ARCH-002 Audit Trail | ✅ PASS (resolved in `/speckit-clarify`) | Every mutation (game edit, PIN regenerate, PIN revoke, new game creation, each bulk-approved athlete) writes a `contributionRecord` — game edit and new-game-creation reuse the existing `"edit"`/`"create"` actions, PIN revoke gets the new `pin_revoke` action (research.md #1), bulk approval reuses `createRosterEntry()`'s existing per-row `"create"` write (research.md #2). No new audit mechanism — the existing table/pattern already satisfies ARCH-002's 5 required fields (actor, action, resource, IP, timestamp). |
| ARCH-005/006 Transactions | ✅ PASS | Game edit and new-game creation are each one short transaction (matches `editRosterEntry()`'s existing pattern). Bulk approval commits per-athlete (matches `bulkImportRoster()`'s existing "a bad row must not block valid ones" precedent, already Constitution-reviewed and accepted in 002's plan.md) — not one all-or-nothing transaction. |
| DES-001 YAGNI | ✅ PASS | No admin-permission-level system introduced (spec Assumptions: only one admin role exists) — not built speculatively. |
| DES-016 DRY | ✅ PASS | Bulk approval's per-row outcome reporting reuses `bulkImportRoster()`'s existing `BulkImportLine`-shaped pattern rather than inventing a second one; new-game duplicate detection reuses `maxpreps-backfill.ts`'s existing `(team, date, opponent)` dedup key rather than a new rule. |
| TEST-001–005 | ✅ PASS (design intent) | Unit tests for grade-inference and dedup-key logic; integration tests for the PIN revoke confirmation gate and partial-failure reporting; Playwright for the full admin journeys. |
| QA-001 Quality Gates | ✅ PASS (deferred to CI) | Unchanged process. |

**Verdict**: All gates pass. No Complexity Tracking justification needed.

## Project Structure

### Documentation (this feature)

```text
specs/003-v3-roadmap/admin-panel-ux/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── game-edit-and-pin.md
│   ├── new-game.md
│   ├── admin-nav-logout.md
│   └── backfill-add-all.md
└── tasks.md               # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
schema/
└── contribution-record.ts             # MODIFIED — contribution_action enum gains "pin_revoke"

lib/
├── db/
│   ├── admin-games.ts                 # MODIFIED — editGame(), createGame() (dedup-checked),
│   │                                   #   revokePin() (new, distinct from revokeAndReissuePin)
│   └── backfill-review.ts             # MODIFIED — groupPendingAthletes() confidence split,
│                                       #   inferGradeFromCurrentRoster(), addAllLooksFine()
└── auth/
    └── admin-session.ts                # UNCHANGED — destroyAdminSession() already exists,
                                         #   just not yet wired to a route/UI

app/
├── admin/(protected)/
│   ├── layout.tsx                      # MODIFIED — AdminNav gains a logout action
│   └── games/
│       ├── page.tsx                    # MODIFIED — PIN status column, edit button, new-game button
│       ├── game-edit-panel.tsx         # NEW — native <dialog>, opponent/date/home-away fields
│       ├── pin-status-badge.tsx        # NEW — active/revoked badge + code
│       ├── revoke-pin-button.tsx       # MODIFIED — becomes "Regenerate" (safe, primary)
│       ├── revoke-only-button.tsx      # NEW — dangerous, confirmation-gated
│       └── new-game-button.tsx         # NEW — native <dialog>, team/opponent/date/home-away
│   └── backfill-review/
│       └── backfill-review-list.tsx    # MODIFIED — "Looks Fine"/"Needs Review" sections,
│                                       #   inferred-grade display, "Add All" button + progress state
├── admin/logout/
│   └── actions.ts                      # NEW — Server Action: destroyAdminSession(),
│                                       #   redirect to /admin/login (mirrors login/actions.ts's
│                                       #   "use server" pattern exactly)
└── api/admin/
    ├── games/
    │   ├── [gameId]/route.ts           # NEW — PATCH (edit)
    │   ├── [gameId]/revoke-pin/route.ts # EXISTING — reused as-is for Regenerate
    │   ├── [gameId]/revoke/route.ts     # NEW — POST, true revoke-without-reissue
    │   └── route.ts                     # NEW — POST (create game)
    ├── backfill-review/
    │   └── add-all/route.ts             # NEW — POST, bulk commit
    └── session-status/route.ts          # NEW — GET, public, reports hasValidAdminSession()

components/
└── admin-nav.tsx                        # MODIFIED — accepts a logout slot, visually distinct

app/(public)/
└── site-header.tsx                      # MODIFIED — client-side session-status fetch,
                                         # conditional Admin link (component split: server
                                         # shell stays static, a new small client component
                                         # does the fetch)

tests/
├── unit/                                 # + grade-inference, dedup-key duplicate detection
├── integration/                          # + PIN revoke confirmation gate, add-all partial
│                                        #   failure, session-status route
└── e2e/                                   # + edit game, revoke PIN, new game, logout, add-all
```

**Structure Decision**: Additive within the existing `app/admin/(protected)/`, `lib/db/`, `components/` structure; sequential implementation (no parallelization opportunity per the source design review's own finding — schema, service layer, and UI form a dependency chain touching an overlapping small file set: `games/page.tsx`, `admin-games.ts`, `backfill-review.ts`, `backfill-review-list.tsx`).

## Complexity Tracking

*No violations to justify — see Constitution Check above.*
