# 01 — Core Features & Multi-Step AI Search Architecture

## 1. AI Search: Chat System with Cached History
- **Unified Chat Interface (`app/(public)/search/search-form.tsx`):**
  - Displays the active conversation as a cohesive chat stream (prior user/assistant message turns + the live active AI Overview card + entity cards + follow-up chips) inside a single unified chat workspace rather than spawning disconnected standalone cells.
  - **Cached Chat History (`localStorage`):**
    - Persists conversation threads (`belmont_chat_sessions_v1`) so users can switch between recent chat threads, continue a previous conversation, or clear history.
    - Persists a client-side normalized question-to-answer cache (`belmont_search_query_cache_v1`, 15-minute TTL) so repeating or clicking back to a previously asked question renders in **0ms** without waiting on the network.

## 2. Handling Multi-Step & Cross-Sport Analytical Questions
Previously, `lib/ai-search/tools.ts` only exposed `getAthleteStats(name)` and `getTeamSchedule(name)`, both gated by `searchAthletesAndGames(name)` (which caps results at 5 rows). That meant the model could not answer cross-team or comparative questions.

We upgraded the tool layer in `lib/ai-search/tools.ts` with two dedicated SQL analytical tools alongside the existing tools:

1. **`findMultiSportAthletes(sports?: string[])`**
   - **Purpose:** Answers questions like *"Who plays for both the soccer and track team?"* or *"Which athletes play multiple varsity sports?"*
   - **How it works:** Executes a batch SQL query across `roster_entry`, `team`, `athlete`, and recorded game appearances to find every athlete associated with 2 or more varsity teams (or matching the requested sport pair such as `["soccer", "track"]`), returning their full names, grades, and sport list in a single round trip.

2. **`compareAthletes(names: string[], sport?: string)`**
   - **Purpose:** Answers questions like *"What sport is this person better at?"* or *"Who is better in their sport, X or Z?"*
   - **How it works:**
     - Fetches the complete multi-sport season rollup (`getAthleteSeasonRollup`) for each named athlete in parallel.
     - Computes **team-relative context** (how the athlete ranks on their own team or what share of their team's scoring/wins/events they account for, plus per-game averages and best marks/times).
     - Gives the model normalized, apples-to-apples context so it can compare:
       - **One athlete across two sports** (e.g., comparing an athlete's team rank, scoring share, and per-game production in Soccer vs. Track).
       - **Two athletes in the same or different sports** (e.g., Athlete X's goals per game and team rank in Soccer vs. Athlete Z's event wins and personal-best marks in Track).

## 3. Shortening AI Overview Wait Times (Latency Architecture)
We identified and eliminated the three biggest latency bottlenecks:

1. **Eliminated the 75-Query Sequential DB Waterfall (`lib/ai-search/context.ts`):**
   - *Before:* `buildFallbackSummary()` looped sequentially (`for (const teamId of currentTeamIds)`) calling `await getTeamSchedule(teamId)` — executing ~75 sequential database round trips to `us-east-2` whenever the summary cache expired.
   - *After:* Replaced with **2 single batch SQL queries** (`team` + `game` via `inArray`) that compute all 28 teams' records in `< 25ms`.
2. **Two-Tier Caching (`lib/ai-search/cache.ts` & `app/api/search/route.ts`):**
   - Added an **L1 in-memory summary cache** in `lib/ai-search/cache.ts` in front of the Postgres `search_cache` table (automatically cleared on `invalidateSummaryCache()`), saving a DB round trip on every search request.
   - Added a **server-side short-TTL response cache** in `app/api/search/route.ts` and a **client-side `localStorage` cache** in `app/(public)/search/search-form.tsx` for instant repeat answers.
3. **Parallel Entity Card Hydration (`app/api/search/route.ts`):**
   - *Before:* `enrichEntityCards()` fetched each matched athlete/team/game card sequentially inside a `for` loop after the LLM finished.
   - *After:* Hydrates all matched entity cards concurrently via `Promise.all`.

## 4. Active Season Date Boundaries on Home Page (`app/(public)/page.tsx`)
- Implemented `getActiveSeasonForDate(now)` in `lib/game/labels.ts`:
  - **Fall:** August 1 (`08-01`) through November 30 (ends December 1)
  - **Winter:** December 1 (`12-01`) through March 24 (ends March 25)
  - **Spring:** March 25 (`03-25`) through July 31 (ends August 1)
- Filtered the Home Page **Active Teams** section to only show teams in the active season, sorted by sport name first.

## 5. Teams Page Organized by Season (Fall, Winter, Spring) then by Sport First (`app/(public)/teams/page.tsx`)
- Grouped `/teams` into outer **Fall Season**, **Winter Season**, and **Spring Season** sections, and within each season grouped and sorted varsity programs **by Sport first** (listing Boys and Girls teams together inside each sport card).
- Removed the redundant `"Stats pending"` (`awaiting_stats`) status pill from `components/game-card.tsx` on team pages.

## 6. Search Autocomplete Game Sport Label (`lib/db/search.ts`)
- Joined `team` in `searchAthletesAndGames` so game autocomplete suggestions include the Belmont team's sport and gender plus `vs.` / `@` and formatted opponent name:
  - Example: `Girls Field Hockey vs. Walpole (2026-10-01)` or `Boys Soccer @ Winchester (2026-10-14)`.

## 7. Instant Navigation with Route Skeletons (`loading.tsx`)
- Added App Router `loading.tsx` skeleton screens across all public and admin route segments (`/`, `/teams`, `/team/[teamId]`, `/box-score/[gameId]`, `/athlete/[athleteId]`, `/search`, `/about`, `/admin`) so route transitions happen immediately on click.
