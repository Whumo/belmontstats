# Phase 1 Data Model: Site Search & Question Answering

## `search_cache` (NEW — `schema/search-cache.ts`)

```ts
export const searchCache = pgTable("search_cache", {
  key: text("key").primaryKey(),          // e.g. "season-summary" (single row today; keyed for future scopes)
  content: text("content").notNull(),      // the compact season-summary text handed to Gemini as fallback
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
```

**Contract**:
- `getCachedSummary(): Promise<string | null>` — returns `content` if present and `updatedAt` is within 1 hour (SC-004); otherwise returns `null` (caller rebuilds).
- `invalidateSummaryCache(): Promise<void>` — deletes the row (or upserts a sentinel), called from both write paths (research.md #3). Simpler than a smart partial-update: the next question after any write rebuilds the summary from scratch, which is cheap at this data scale.
- `setCachedSummary(content: string): Promise<void>` — atomic upsert (`onConflictDoUpdate` on `key`), mirroring `rate_limit_bucket`'s pattern.

No relationship to other tables — this is a derived, rebuildable cache, not a source of truth.

## Structured search — no new table

`searchAthletesAndGames(query: string)` (`lib/db/search.ts`) reads existing tables only:

```ts
export interface SearchResult {
  kind: "athlete" | "team" | "game";
  id: string;
  label: string;
  url: string;
}

export async function searchAthletesAndGames(query: string): Promise<SearchResult[]>;
```

Queries `athlete` (name `ILIKE`), `team` joined to `season` (label via `formatSportLabel`), and `game` (`opponent ILIKE`) — the same read primitives `lib/db/public-reads.ts` and `lib/rollup/index.ts` already expose, combined and capped at 5 total results (FR-010, ordered by relevance: exact-prefix matches first, then substring matches).

## Tool functions (no new table)

```ts
// lib/ai-search/tools.ts
export async function getAthleteStats(name: string): Promise<AthleteSeasonRollup[]>; // 0, 1, or 2+ (Issue 5 — ambiguous matches ALL returned)
export async function getTeamSchedule(name: string): Promise<TeamScheduleData[]>;
```

Both call `searchAthletesAndGames()` (or a narrower athlete/team-only variant of it) to resolve `name` to zero, one, or multiple matching rows, then fetch each match's full data via the existing `getAthleteSeasonRollup()` / `getTeamSchedule()` functions already in `lib/rollup/index.ts` / `lib/db/public-reads.ts`. No new schema — this is an orchestration layer over existing reads.

## Migrations

One schema change (`npm run db:push`):

1. **Create `search_cache` table** — new, no dependency on existing tables, no data migration needed (starts empty; first question after deploy rebuilds it).
