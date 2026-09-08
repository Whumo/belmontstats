# Phase 0 Research: Varsity Sports Hub (v1)

## 1. Admin-route authentication mechanism

**Decision**: A single shared admin secret (password), checked via a Server
Action on `/admin/login`, issuing an httpOnly session cookie. The `/admin`
route segment's layout checks for a valid session and redirects to login if
absent (defense-in-depth: also re-checked inside the admin route
handlers/server actions themselves, not just at the layout).

**Rationale**: There is exactly one administrator (the founder) — no
multi-user roles, no signup flow, no password reset flow needed. A full
user-accounts system would be speculative generality for a need that will
never exist (DES-001 YAGNI, DES-009 no speculative generality). The
server-centric Server Action + httpOnly cookie pattern is the current
recommended approach for Next.js App Router auth, and checking auth at both
the layout and the individual route handlers satisfies the "defense in
depth" principle in current guidance and satisfies constitution SEC-003
(auth middleware on every protected route) without building account
infrastructure the spec never asked for. [WorkOS, 2026](https://workos.com/blog/nextjs-app-router-authentication-guide-2026)

**Alternatives considered**:

- Full auth provider (NextAuth.js, Auth0, WorkOS) — rejected: massive
  overkill for a single, fixed administrator; adds a real dependency and
  configuration surface for zero functional benefit at this scale.
- No admin auth at all — rejected: PIN revocation is a real
  mutation with blast radius (anyone could lock the crew out of a game);
  constitution SEC-003 treats this as a hard requirement, not optional.

## 2. Audit-trail field completeness (constitution ARCH-002)

**Decision**: Extend the contribution record (already specified in FR-009)
to also capture the requesting IP address and an explicit `action` field
(`submit` | `edit`) and `resource` reference (the game ID), alongside the
existing self-reported name/initials and timestamp. This is a data-model
addition invisible to the end user — no change to spec.md's user-facing
behavior, since nothing about the crew's experience changes.

**Rationale**: Constitution ARCH-002 requires actor, action, resource, IP,
and timestamp on every mutation, with no exceptions listed. The name/
initials field already covers a self-reported "actor"; IP, action, and
resource are cheap additions that require no new UI and no new user
interaction. Capturing IP does not conflict with the earlier, repeatedly-
reaffirmed decision to avoid login accounts — it's automatic, server-side,
and doesn't add friction to the crew's flow.

**Alternatives considered**:

- Leave the audit trail as name/initials + timestamp only, documenting the
  gap as an accepted constitution exception — rejected: the missing fields
  cost nothing to add and there's no competing constraint (like added user
  friction) that would justify an exception.

## 3. Distributed rate limiting on Vercel serverless

**AMENDED 2026-09-07** (founder direction, mid-implementation): replaced
with a Postgres-backed fixed-window counter (`schema/rate-limit-bucket.ts`,
`lib/auth/rate-limit.ts`), applied to admin-login attempts and AI-search
per-visitor limiting. **PIN-attempt limiting was removed entirely** at the
founder's explicit direction, alongside a PIN length increase from 4 to 6
digits. spec.md FR-007 was formally revised to match (see its
Clarifications entry) rather than left silently unmet.

**Original decision (superseded below)**: Upstash Redis (HTTP-based,
Edge-runtime compatible) with its official rate-limiting library, applied
at two points: PIN-attempt limiting (in the entry-form route) and
AI-search per-visitor limiting (in the search route). Both are
visitor-scoped (by IP or a lightweight visitor identifier), not
account-scoped, since there are no accounts.

**Original rationale**: Vercel serverless functions are stateless and
isolated per invocation — an in-memory counter does not persist across
requests, so a distributed store is required for rate limiting to work at
all. Upstash Redis is purpose-built for this (HTTP-based so it works from
the Edge runtime, not just Node), has a free tier that comfortably covers
this project's scale, and is the standard, "boring by default" choice for
this exact problem on Vercel. [Upstash, 2026](https://upstash.com/blog/edge-rate-limiting) [OneUptime, 2026](https://oneuptime.com/blog/post/2026-03-31-redis-nextjs-edge-rate-limiting/view)

**Why Postgres instead, on reconsideration**: the founder preferred not to
provision a second third-party service when this project already runs a
Postgres DB with the same "shared, atomic counter" property Redis was
chosen for — a single `INSERT ... ON CONFLICT DO UPDATE` upsert is atomic
under concurrent serverless invocations the same way Redis's `INCR` is,
just against infrastructure already in the stack. At this project's scale
(tens to low hundreds of concurrent visitors, per plan.md), the extra
DB round-trip has no measurable cost.

**Alternatives considered**:

- In-memory counter — rejected: does not work correctly across serverless
  invocations; would silently fail to actually rate-limit anything.
- Vercel Firewall/WAF built-in rate limiting — rejected for v1: requires a
  paid Vercel plan (Pro/Enterprise), conflicting with the project's
  zero-budget constraint; Upstash's free tier achieves the same outcome at
  no cost.

## 4. ORM and schema management (Drizzle)

**Decision**: Drizzle ORM with SQL-shaped, TypeScript-native schema
definitions and its migration tooling (`drizzle-kit`).

**Rationale**: Already selected during `/plan-eng-review` for its
serverless/edge-native footprint (smaller bundle, faster cold starts than
Prisma) and its fit with the rigid per-sport-table schema design (typed
columns, not a generic/EAV model). Confirmed here as still current
best-practice guidance for a greenfield Next.js + Postgres project on
Vercel.

**Alternatives considered**: Already evaluated in the eng review (Prisma
rejected for larger serverless cold-start footprint); not re-litigated
here.

## 5. AI search architecture (Gemini Flash, direct context injection)

**Decision**: No RAG/vector-database pipeline. On each search query, fetch
the relevant public data (schedules, box scores, rosters, rollups) with the
same Drizzle queries the public pages already use, and pass it directly in
the prompt to Gemini Flash alongside the user's question.

**AMENDED 2026-09-07** (founder direction): the specific model is
`gemini-3.1-flash-lite` via `@google/genai`'s Interactions API
(`client.interactions.create`), not the plain Flash tier — Flash-Lite is
cheaper/faster and this feature's per-query workload (a small amount of
public data plus one question, answered in a sentence or two) doesn't need
Flash's extra capability. The founder initially asked for a "3.8
Flash-Lite" variant; no such model exists as of this writing — the current
Flash-Lite line tops out at `gemini-3.1-flash-lite` (`gemini-3.8-flash`,
without "-lite", is the newest plain-Flash release), so that's the model
pinned here instead. **CORRECTED 2026-09-07, same day, during Phase 6
implementation**: this section originally named `gemini-3.5-flash-lite`,
which doesn't exist — the installed `@google/genai@2.21.0` SDK's own typed
model list (`node_modules/@google/genai/dist/genai.d.ts`) enumerates the
real Flash-Lite lineup as topping out at `gemini-3.1-flash-lite` (there's
also a `gemini-flash-lite-latest` floating alias, not used here since the
founder's intent was a deliberate pin, not an auto-rotating one). Caught
before any code shipped against the wrong name.

**Rationale**: Already decided in `/plan-eng-review` — a single school's
season is a few hundred rows, well within a single prompt's context window,
and current guidance explicitly supports skipping RAG/chunking pipelines
for datasets this small. Re-confirmed here as still correct; no new
research needed since the underlying data-scale assumption hasn't changed.

**Alternatives considered**: Already evaluated in the eng review (embeddings

- vector search rejected as overkill at this scale); not re-litigated here.

## 6. Testing stack (Vitest + Playwright)

**Decision**: Vitest for unit/integration tests (`lib/*`, service-layer
logic), Playwright for end-to-end journeys (crew submission → public
viewing → rollup update).

**Rationale**: Standard, current pairing for a TypeScript/Next.js project;
already selected in `/plan-eng-review`. Vitest's fast, ESM-native runner
fits Drizzle's TypeScript-first design; Playwright is the current standard
for cross-browser E2E on Next.js apps.

**Alternatives considered**: Jest — heavier configuration for ESM/TypeScript
projects than Vitest; no compelling advantage for a greenfield project.
