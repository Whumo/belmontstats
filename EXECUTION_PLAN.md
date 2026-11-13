# Belmont Stats (`Varsity_Sports_App`) - Zero-Context Execution Plan

> **Purpose of this document:** Give any AI agent or developer arriving with zero prior conversation context a complete, exact picture of:
> 1. What this project is, its tech stack, and its current working-tree state.
> 2. Every test contract and linting/humanizer invariant that **must never be broken**.
> 3. The exact file-by-file technical architecture and implementation plan for the next wave of product features, AI search upgrades, and design/motion polish passes.

---

## 1. Project Overview & Tech Stack

**Belmont Stats** is a varsity athletics portal for **Belmont High School (Belmont, MA - Marauders, Middlesex League)**. It tracks team rosters, schedules, box scores, athlete career/season stats, MaxPreps sync previews, and an AI-powered conversational sports search assistant.

- **Framework:** Next.js App Router (TypeScript, React 19, Server Components + Client Components)
- **Database:** Supabase Postgres via Drizzle ORM (`lib/db/`, schemas in `schema/`)
- **Styling & Motion:** Tailwind CSS + CSS custom properties (`app/globals.css`, Marauder Maroon `#660000` & Navy `#1D2951` palette, zero-flash dark mode) + `framer-motion`
- **AI Search SDK:** `@google/genai` (`lib/ai-search/gemini.ts`, `lib/ai-search/search.ts`, `lib/ai-search/tools.ts`, `lib/ai-search/context.ts`, `lib/ai-search/cache.ts`)
- **Testing:** Vitest (`npm.cmd run test`), TypeScript (`npm.cmd run typecheck`), ESLint (`npm.cmd run lint`)
- **OS / Shell Note:** On Windows PowerShell, always invoke `npm.cmd` and `npx.cmd` instead of `npm`/`npx`.

---

## 2. Current State of the Repository (Already Implemented & Passing All 69 Test Suites)

Commit `ffcf8e7` completed Milestones 1-6, and the working tree currently contains **14 completed pre-ship refinements** verified at **0 typecheck errors, 0 lint errors, and 69/69 passing test files (420 tests)**:

1. **Branding & Logos:** Official Belmont Stats logo wired into `public/images/belmont-stats-logo.png`, `app/icon.png`, and `components/logo.tsx`. Admin (`app/admin/(protected)/admin-header.tsx`) and Entry (`app/entry/(protected)/layout.tsx`) headers link back to `/`.
2. **Team Header Photography & Hero Carousel:**
   - Photos organized under `public/images/teams/` and `public/images/hero/`.
   - Team pages (`app/(public)/team/[teamId]/page.tsx`) use `objectPosition: "center 15%"`, `min-h-[360px] md:min-h-[400px]`, and a full-bleed `absolute inset-0` maroon/navy gradient overlay so players' heads are never cropped and no uncovered strip appears at the edges.
   - `config/school.config.ts` includes Boys Indoor Track header (`boys-track-header.jpg`) in `heroImages` and maps Indoor Track to `boys-track-header.jpg`.
   - `components/hero-slideshow.tsx` preloads all slide images on mount for zero-delay transitions.
3. **Colorway & Result Badges:**
   - Wins (`W`) render with WCAG AA green badges and Losses (`L`) render with WCAG AA red badges in `components/game-card.tsx` and `components/compact-game-row.tsx`.
4. **Navigation & Home Page Layout:**
   - Top bar (`app/(public)/site-header.tsx`) ordered: `Home` -> `Teams` -> `Search` -> `About`.
   - Release label on `app/(public)/page.tsx` renders as plain text (no pill border/background), and the old "Conversational sports search" and "D2 Middlesex League" pills and suggested starter questions were removed.
   - Home search (`components/home-search-form.tsx`) redirects directly to `/search?q=...`.
   - Upcoming games on `app/(public)/page.tsx` dynamically filter against today's Eastern Time (`America/New_York`) date so past games automatically drop off.
5. **Basketball & Track Enhancements:**
   - Boys & Girls Basketball (`basketball`) added to `config/school.config.ts`, `lib/game/labels.ts`, `components/sport-icon-badge.tsx`, and seeded in the database under Winter.
   - Track values rounded to 2 decimal places in `lib/game/labels.ts`.
   - Dual-meet team scores (`teamScore`, `opponentScore`), `startTime`, `eventName`, and "Create Event" added to `schema/game.ts`, `lib/db/admin-games.ts`, and `app/admin/(protected)/games/`.
6. **Admin Traffic, Docs Versioning, & Next Config:**
   - `/admin/traffic` (`schema/page-view.ts`, `lib/db/traffic.ts`, `/api/telemetry/view`) and `/admin/sync` MaxPreps scan trigger (`app/api/admin/sync/maxpreps/`).
   - Docs organized into `docs/1.1`, `docs/1.2`, and `docs/1.3-alpha`.
   - `devIndicators: false` set in `next.config.ts`.

---

## 3. Critical Invariants & Test Contracts (READ BEFORE EDITING)

Any AI agent editing this repo **MUST** preserve these automated test invariants:

1. **`tests/unit/conversational-ai-search.test.ts` (String & Humanizer Invariants on `app/(public)/search/*`):**
   - `app/(public)/search/search-form.tsx` (and sibling `.tsx` files in `app/(public)/search/`) **MUST NEVER contain**:
     - Em-dashes (`—`), en-dashes (`–`), or spaced double-hyphens (` -- `).
     - Banned AI words: `delve`, `tapestry`, `vibrant`, `testament`, `underscore`, `pivotal`, `seamless`, `foster`, `realm`, `beacon`, `landscape`, `meticulous`, `intricate`, `leverage`, `synergy`, `holistic`, `paradigm`, `groundbreaking`, `unparalleled`, `transformative`, `elevate`, `unlock`, `empower`, `streamline`, `cutting-edge`, `next-gen`, `game-changer`, `catalyze`, `harnesses`, `boasts`.
   - `app/(public)/search/search-form.tsx` **MUST contain** these exact tokens/patterns:
     - `turns` state, `conversationId` state, `handleResetTopic`, `"New Topic"`, `isOffline`, `"Offline Mode Active"`, `autocomplete`, `role="status"`, `role="alert"`, `AIOverviewSkeleton`, `latestTurn`, `<AIOverviewCard`, `initialQuery`, `URLSearchParams`, `executeSearch`.
     - It **MUST NOT** match `/turns\.map\([^)]*\)\s*=>\s*\(?<AIOverviewCard/` (i.e. do not render multiple `<AIOverviewCard>` instances inside `turns.map`).
2. **`tests/contract/ai-search.test.ts` (`askGemini` Mock Contract):**
   - Contract tests mock `vi.mock("@/lib/ai-search/gemini", () => ({ askGemini: vi.fn() }))` and call `POST /api/search` -> `answerSearchQuestion(question, history, conversationId)`.
   - Therefore, `answerSearchQuestion` in `lib/ai-search/search.ts` **MUST** continue calling `askGemini(promptWithContext, SYSTEM_INSTRUCTION, history, conversationId)` and parsing its JSON response (`{ answer, sourceUrl }`).
3. **`tests/integration/season-grouping.test.ts` (`getAllTeams()` Order Contract):**
   - This integration test calls `getAllTeams()` from `lib/db/public-reads.ts` and asserts that the returned array is ordered by season (`["fall", "winter", "spring"]`).
   - Therefore, **do NOT change the sort order returned by `getAllTeams()` in `lib/db/public-reads.ts`**. Instead, perform the "sort/group by sport first" transformation inside `app/(public)/teams/page.tsx` (or a separate helper).

---

## 4. Detailed Implementation Plan for Phase 2 (6 Core Features + Multi-Agent Polish Workflow)

### Feature 1: AI Search Chat System with Cached History, Multi-Step Reasoning, & Low Latency

#### 1A. Why AI Search Currently Has Long Wait Times (Root-Cause Diagnosis)
1. **The 75-Query Waterfall in `lib/ai-search/context.ts` (`buildFallbackSummary`):**
   - Right now, whenever the `ai_context_summary` cache expires (every 5 minutes) or misses, `buildFallbackSummary()` queries all ~25 current teams and then runs a sequential `for (const teamId of currentTeamIds)` loop calling `getTeamSchedule(teamId)`. Each `getTeamSchedule` call runs 3 sequential database queries (`team`, `game` list, `athlete` count), totaling **~75 sequential round-trips to Supabase Postgres** before Gemini is even called!
2. **Sequential Entity Card Enrichment in `app/api/search/route.ts` (`enrichEntityCards`):**
   - After Gemini returns, `enrichEntityCards()` loops sequentially and calls `fetchAthleteCard`, which in turn calls `getAthleteSeasonRollup()` (multiple heavy queries).
3. **Multi-Round LLM Tool Calls (`lib/ai-search/tools.ts`):**
   - Questions like *"Who plays for both the soccer and track team?"* or *"Who is better in their sport, X or Z?"* currently force Gemini to guess team IDs and make up to 4 sequential LLM tool-calling round-trips (`MAX_TOOL_ROUNDS = 4`), adding 2-4 seconds per round-trip.

#### 1B. How We Fix Wait Times (Latency Architecture)
1. **Replace the 75-Query Loop in `lib/ai-search/context.ts` with 2 Parallel SQL Queries + L1 Memory Cache:**
   - In `lib/ai-search/context.ts`, replace the `for (const teamId of currentTeamIds)` loop with a single parallel `Promise.all` fetching:
     - All current-season teams (`team` table)
     - All non-deleted games for those teams (`inArray(game.teamId, currentTeamIds)`)
     - Athlete counts grouped by `teamId` (`count()` with `groupBy(athlete.teamId)`)
   - Compute wins, losses, ties, and recent/upcoming games in memory in <5ms (2 DB queries total instead of 75).
   - In `lib/ai-search/cache.ts`, add an in-memory L1 cache (`let memoryCache: { summaryText: string; expiresAt: number } | null = null`) with stale-while-revalidate so warm requests take **0ms** for context lookup.
2. **Response & Query Caching + Parallel Entity Enrichment in `app/api/search/route.ts`:**
   - Add an in-memory LRU/TTL cache in `lib/ai-search/cache.ts` keyed by normalized `(question, conversationId)` for identical repeat queries.
   - Make `enrichEntityCards` in `app/api/search/route.ts` run concurrently and cap enrichment timeout so card metadata never blocks the chat response.

#### 1C. How We Enable Multi-Step & Cross-Sport Analytical Questions
To let the AI accurately answer multi-step questions without hallucinating or burning 4 sequential LLM tool rounds, we upgrade `lib/ai-search/tools.ts` and `lib/ai-search/search.ts` with **4 specialized SQL analytical tools**:
1. `findMultiSportAthletes(sportA?: string, sportB?: string, nameQuery?: string)`:
   - Joins `athlete` and `team` records across seasons/sports by normalized athlete name (`firstName + lastName`) and `graduationYear` (since an athlete on Fall Soccer and Winter Indoor Track may have either a shared athlete row or matching name + grad year across team rosters, plus `gameStat` participation across sports).
   - Immediately answers: *"Who plays for both the soccer and track team?"* or *"Which athletes play multiple sports?"* in a single tool call.
2. `compareAthletes(athleteNames: string[], sport?: string)`:
   - Fuzzy-matches two or more athletes (or fetches all sports/stats for a single athlete across seasons), retrieves their full `gameStat` JSONB metrics, computes per-game averages, team win contribution, and rank among teammates on the same team/sport (`percentile` / `rankOnTeam`), and returns a structured comparison table.
   - Immediately answers:
     - *"What sport is this person better at?"* (compares their rank/production across every sport they play)
     - *"Who is better in their sport, X or Z?"* (compares Athlete X's relative dominance/stats in their sport vs. Athlete Z's relative dominance/stats in theirs, citing exact numbers).
3. `getSportStandingsAndLeaders(sport?: string, season?: string)`:
   - Returns team W-L-T records, points/goals for & against, and top statistical performers for a sport or season in one call.
4. Existing `getAthleteStats` & `getTeamSchedule` (upgraded to also accept fuzzy name/sport strings if Gemini passes a name or slug instead of a UUID, eliminating wasted "ID lookup" tool rounds).

#### 1D. Chat System UI with Cached History (`app/(public)/search/search-form.tsx`)
- Transform `/search` into a cohesive chat system with **cached conversation history in `localStorage`** (`belmont_ai_chat_sessions_v1`):
  - **Saved Chat Sessions Bar / Drawer:** Users can switch between previous chat threads (each storing `id`, `title`, `updatedAt`, `conversationId`, `turns`), start a `"New Topic"` (`handleResetTopic`), or clear history.
  - **Unified Chat Thread:** Inside the active chat session, render user messages and assistant responses in a clean, scrollable chat timeline. The active/latest assistant response renders inside `<AIOverviewCard>` (preserving the `latestTurn` and `<AIOverviewCard` test invariants and never calling `<AIOverviewCard` inside `turns.map`), while earlier turns in the same session render as clean conversational chat bubbles with clickable source citation links and follow-up chips.
  - **Skeleton Loading Animation:** While waiting for a reply, display `AIOverviewSkeleton` inside the active assistant turn slot with smooth Framer Motion transitions.

---

### Feature 2: Home Page "Active Teams" Season Filter (`app/(public)/page.tsx`)

**Requirement:** On the home page, the "Active Teams" section must only show teams currently in their active season based on these calendar boundaries (evaluated in `America/New_York` time):
- **Fall:** August 1 (`08-01`) through November 30 (ends December 1 `12-01` when Winter starts)
- **Winter:** December 1 (`12-01`) through March 24 (ends March 25 `03-25` when Spring starts)
- **Spring:** March 25 (`03-25`) through July 31 (ends August 1 `08-01` when Fall starts)

**Implementation (`app/(public)/page.tsx`):**
- Add a pure helper `getCurrentSeasonType(now = new Date()): "fall" | "winter" | "spring"`:
  ```ts
  export function getCurrentSeasonType(now: Date = new Date()): "fall" | "winter" | "spring" {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      month: "numeric",
      day: "numeric",
    }).formatToParts(now);
    const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
    const day = Number(parts.find((p) => p.type === "day")?.value ?? 1);

    // Fall: Aug 1 (8/1) to Nov 30 (before Dec 1)
    if (month >= 8 && month <= 11) return "fall";
    // Winter: Dec 1 (12/1) to Mar 24 (before Mar 25)
    if (month === 12 || month === 1 || month === 2 || (month === 3 && day < 25)) return "winter";
    // Spring: Mar 25 (3/25) to Jul 31 (before Aug 1)
    return "spring";
  }
  ```
- Filter `allTeams` on `app/(public)/page.tsx` by `team.seasonType === activeSeason` (with a fallback to `allTeams` only if the DB has zero teams seeded for that season). Update the section subtitle to show the active season (e.g. `Fall Season`, `Winter Season`, or `Spring Season`).

---

### Feature 3: Teams Page Organized by Sport First (`app/(public)/teams/page.tsx`)

**Requirement:** Teams on `/teams` should be organized by **sport first** rather than grouped by Fall/Winter/Spring first.

**Implementation (`app/(public)/teams/page.tsx`):**
- Keep `getAllTeams()` in `lib/db/public-reads.ts` unchanged so `tests/integration/season-grouping.test.ts` continues to pass.
- In `app/(public)/teams/page.tsx`, group teams by `team.sport` (ordered alphabetically by display sport name, e.g. Basketball, Cross Country, Field Hockey, Football, Ice Hockey, Indoor Track, Lacrosse, Outdoor Track, Soccer, Swimming, Tennis, Volleyball).
- Within each sport section, display the teams (Boys / Girls / Coed) sorted cleanly with a season badge (`Fall`, `Winter`, `Spring`), sport icon badge, gender label, and varsity level.

---

### Feature 4: Search Autocomplete Game Label Includes Belmont Sport (`lib/db/search.ts` & `components/home-search-form.tsx`)

**Requirement:** When an autocomplete suggestion for a game appears, include the Belmont sport & gender and `vs.`/`@` prefix:
- Example: `"Girls Field Hockey vs. Walpole (2026-10-12)"` or `"Boys Soccer @ Lexington (2026-10-15)"` instead of `"vs. Walpole (2026-10-12)"`.

**Implementation (`lib/db/search.ts`):**
- In `searchAthletesAndGames(query)`:
  - Join `game` with `team` (`innerJoin(team, sql`${game.teamId} = ${team.id}`)`).
  - Select `id: game.id`, `opponent: game.opponent`, `date: game.date`, `homeAway: game.homeAway`, `sport: team.sport`, `gender: team.gender`.
  - Format the game label using `formatSportLabel(g.sport as SportName, g.gender as Gender)` and `g.homeAway === "away" ? "@" : "vs."`:
    ```ts
    const sportLabel = formatSportLabel(g.sport as SportName, g.gender as Gender);
    const prefix = g.homeAway === "away" ? "@" : "vs.";
    return {
      kind: "game" as const,
      id: g.id,
      label: `${sportLabel} ${prefix} ${formatOpponentName(g.opponent)} (${g.date})`,
      href: `/box-score/${g.id}`,
    };
    ```
- Also wire live autocomplete dropdown suggestions into `components/home-search-form.tsx` so typing a team, athlete, or opponent on the home page shows instant clickable autocomplete matches (while submitting the form still redirects to `/search?q=...`).

---

### Feature 5: Instant Navigation with Skeleton Loading Screens (`loading.tsx`)

**Requirement:** Instead of waiting on the previous page for server DB queries to finish before navigating, route transitions should immediately switch to the target page and display a skeleton loading animation.

**Implementation:**
Create polished, layout-matched Next.js App Router `loading.tsx` files using `components/ui/skeleton.tsx` across all route segments:
1. `app/(public)/loading.tsx` (Home / general public fallback skeleton)
2. `app/(public)/teams/loading.tsx` (Sport-grouped team cards grid skeleton)
3. `app/(public)/team/[teamId]/loading.tsx` (Full-bleed team hero banner skeleton + record stat cards + schedule & roster skeletons)
4. `app/(public)/box-score/[gameId]/loading.tsx` (Scoreboard header + box score table skeleton)
5. `app/(public)/athlete/[athleteId]/loading.tsx` (Athlete profile header + season stats & game log skeletons)
6. `app/(public)/search/loading.tsx` (Search chat interface + `AIOverviewSkeleton`)
7. `app/(public)/about/loading.tsx` (About page header + cards skeleton)
8. `app/admin/(protected)/loading.tsx` (Admin dashboard skeleton)

---

### Feature 6: Post-Implementation Multi-Agent Skill Workflow

Once Features 1-5 are implemented and verified with `npm.cmd run typecheck`, `npm.cmd run lint`, and `npm.cmd run test`:

1. **Step A - `/ask-sonner` Audit & Anti-AI-Slop Quality Critique:**
   - Invoke a subagent instructed with `C:\Users\papaj\.gemini\config\skills\ask-sonner\SKILL.md` to review and upgrade toast notifications (`sonner`) across the app (admin actions, search feedback, clipboard/share actions, dark-mode theming).
   - Have that agent also produce a concrete critique of how to make the entire app look less "AI sloppy" and higher quality for a real high school varsity sports portal (typography hierarchy, tabular numerals, card density, border/shadow restraint, authentic sports-journalism data presentation).
2. **Step B - User Approval Gate:**
   - Present the `/ask-sonner` changes and the anti-AI-slop design critique to the user and wait for explicit approval before applying the visual overhaul.
3. **Step C - Specialist Design & Performance Subagents (Post-Approval):**
   - After user approval, apply the approved changes and run subagents equipped with:
     - `/emil-design-eng` (`C:\Users\papaj\.gemini\config\skills\emil-design-eng\SKILL.md`) for UI polish, micro-interactions, and invisible details.
     - `/apple-design` (`C:\Users\papaj\.gemini\config\skills\apple-design\SKILL.md`) and `/mobile-native` (`C:\Users\papaj\.gemini\config\skills\mobile-native\SKILL.md`) for fluid physics, optical typography, touch targets, safe areas, and native-feeling mobile behavior.
     - `/animation-performance` (`C:\Users\papaj\.gemini\config\skills\animation-performance\SKILL.md`) to ensure every Framer Motion and CSS animation stays on the compositor thread (`transform`, `opacity`) with zero layout thrash.
   - Re-verify all tests, typecheck, and lint before final commit.
