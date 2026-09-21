# Contract: Cross-Season Team Query

New function in `lib/db/public-reads.ts`: `getTeamSeasonHistory(sport, gender)`.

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

**Behavior**:
- Returns one entry per `Team` row matching `(sport, gender)`, across every `Season`.
- Ordered by `season.startDate` descending (most recent season first) — matches the season dropdown's expected default (current season shown first).
- `wins`/`losses`/`ties` computed from that `Team`'s `game` rows' `teamScore`/`opponentScore` — only games with both scores recorded count toward the record; scheduled/no-data games are excluded (consistent with how the highlight strip and widget cards already treat incomplete games).
- Empty result (`[]`) if no `Team` rows exist for `(sport, gender)` at all — the calling page (Program History) shows the sparse-state message (FR-015), not an error.

**Callers**: team page's season `<select>` options (User Story 1, populates the dropdown), Program History page (`app/(public)/team/[teamId]/history/page.tsx`, User Story 4, renders the full list with per-season records).

**Non-goal**: this function does not itself implement the "jump into a specific season's schedule" link — that's a plain `<Link href="/team/{teamId}?season={seasonLabel}">` in the consuming page, reusing the URL-driven season-select pattern already decided for the team page (Issue 2).
