# Phase 1 Data Model: Public Site Design Overhaul

No schema changes. This feature is read-only against existing tables, plus one query addition and one new query function.

## `getTeamSchedule()` (`lib/db/public-reads.ts`) — MODIFIED

Roster `select` gains `jerseyNumber: rosterEntry.jerseyNumber` (research.md #3). Return type `TeamScheduleData.roster` entries gain:

```ts
roster: { id: string; firstName: string; lastName: string; jerseyNumber: number | null }[];
```

Display: a documented silhouette fallback avatar (existing `v1-design.md` convention) when `jerseyNumber` is `null` — no schema or query change needed for the fallback itself, purely a rendering concern in `components/avatar.tsx` (existing component, confirmed present).

## `getTeamSeasonHistory()` (`lib/db/public-reads.ts`) — NEW

```ts
export interface TeamSeasonSummary {
  teamId: string;
  seasonLabel: string;
  seasonType: SeasonType;
  wins: number;
  losses: number;
  ties: number;
}

export async function getTeamSeasonHistory(
  sport: SportName,
  gender: Gender,
): Promise<TeamSeasonSummary[]>;
```

Queries every `Team` row matching `(sport, gender)` across all `Season` rows (joined via `team.seasonId`), ordered by `season.startDate` descending (most recent first). For each `Team`, computes win/loss/tie record from its `game` rows' `teamScore`/`opponentScore` (reusing the same result-derivation logic the highlight strip and widget cards use — not a new computation, just applied across every season's `Team` instead of one).

**Consumers**: the team page's season `<select>` (options list, User Story 1), the Program History page (User Story 4).

## `getAlumniBySport()` (`lib/db/alumni.ts`, built in `class-year-alumni-model`) — CONSUMED HERE, NOT BUILT HERE

The Public Alumni page (User Story 5, FR-014) calls this function as-is. No new query is added by `design-overhaul` for alumni data — see `class-year-alumni-model/contracts/alumni-query.md` for its contract. This feature is a pure consumer.

## Shared formatters (`lib/game/labels.ts`) — MODIFIED, no data model, pure functions

```ts
export function formatOpponentName(rawName: string): string;  // FR-008
export function formatDuration(seconds: number): string;       // FR-010
```

No new config table; `schoolConfig.homeState` (research.md #2) is a plain string literal added to the existing `config/school.config.ts` object, not a database value.
