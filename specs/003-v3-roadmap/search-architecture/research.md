# Phase 0 Research: Site Search & Question Answering

## 1. Entity matching: Gemini tool/function calling vs. custom rule-based parsing

**Decision**: Give Gemini callable functions (`getAthleteStats(name)`, `getTeamSchedule(name)`) via the SDK's `tools` parameter, letting the model decide when and what to look up, rather than a custom text parser scanning the question for entity mentions.

**Rationale**: Verified feasible against the actually-installed SDK: `node_modules/@google/genai/dist/genai.d.ts` declares `tools?:` on the interaction-config types the current `askGemini()` (`lib/ai-search/gemini.ts`) already calls through `interactions.create()`. This eliminates the false-positive risk a rule-based text parser would have (`ILIKE`-matching a full free-form question against a few hundred names would collide with any common surname that's also an ordinary English word) — the model requests a specific name via a structured function call, not by scanning raw text. It also removes an entire class of "how does the parser stay fresh" questions, since there's no preloaded name list to begin with — each tool call does one targeted DB lookup via `searchAthletesAndGames()`.

**Alternatives considered**: Rule-based entity-matching against a known name list — the originally-decided approach; superseded once tool calling was confirmed available in the installed SDK version. Embedding-based RAG — rejected as real new infrastructure this data scale (a few hundred rows total) doesn't need.

## 2. Cache storage mechanism

**Decision**: Postgres-backed, a new `search_cache` table, reusing `lib/auth/rate-limit.ts`'s exact atomic-upsert pattern (`onConflictDoUpdate`).

**Rationale**: An in-memory cache would not reliably survive Vercel's stateless serverless invocations — this codebase already solved the identical constraint for `rate_limit_bucket` (`lib/auth/rate-limit.ts`), specifically because of this. Reusing that proven pattern rather than introducing a new caching mechanism (e.g., an external Redis) is consistent with the project's zero/near-zero-budget envelope (no new infrastructure provider).

**Alternatives considered**: In-memory `Map` cache — rejected, doesn't survive across invocations. External cache service (Redis/Upstash) — rejected as a new infrastructure dependency (Constitution PROC-015 "ask first") for a problem the existing DB-backed pattern already solves.

## 3. Cache invalidation coverage

**Decision**: Both write paths that can change stats call the same invalidation function: `app/api/entry/[gameId]/route.ts` (crew stat submission) AND `lib/scraper/stat-sync.ts` (the 3 active cron-driven sync paths: schedule sync every 6h, weekly MileSplit/SwimCloud, the MaxPreps manual trigger).

**Rationale**: Stats are written by two genuinely separate code paths today. Hooking invalidation into only the entry API would leave the cache stale for hours after every automated sync — reopening exactly the "wrong/stale answers" bug this redesign exists to fix. Confirmed via source inspection: `lib/scraper/stat-sync.ts` is the single write point all 3 sync triggers funnel through, so one invalidation call site there covers all of them.

**Alternatives considered**: Invalidating only on manual entry — rejected, verified to leave a real, multi-hour staleness gap.

## 4. Structured search matching technique

**Decision**: Postgres `ILIKE` via Drizzle's `ilike()` operator against `athlete.firstName`/`lastName`, `team` (joined to `formatSportLabel`), and `game.opponent`. No trigram/fuzzy matching.

**Rationale**: At this data scale (a few hundred rows), a simple substring `ILIKE` query is sub-50ms with no index tuning required, and needs no new extension (`pg_trgm`) — a genuinely simpler solution that satisfies FR-001's 300ms budget with large margin. Fuzzy/typo-tolerant matching was explicitly ruled unnecessary in `spec.md`'s Assumptions.

**Alternatives considered**: `pg_trgm` trigram similarity — rejected as unneeded complexity/new extension for a requirement (typo tolerance) the spec explicitly doesn't ask for.

## 5. Autocomplete rate limiting

**Decision**: A new, separate `RateLimitRule` for the autocomplete endpoint, sized for its actual traffic pattern (fires on every keystroke), reusing `assertNotRateLimited()` from `lib/auth/rate-limit.ts` under a different `scope` string (`"autocomplete"` vs. the existing `"search"`).

**Rationale**: The existing `searchRule` (20/hour) is sized for infrequent full questions — applying it to per-keystroke autocomplete traffic would trip it almost immediately for any real user. `assertNotRateLimited()` already namespaces by `scope`, so this needs no new mechanism, just a new rule constant and scope string.
