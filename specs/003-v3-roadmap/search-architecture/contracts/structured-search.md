# Contract: Structured Search

New file: `lib/db/search.ts`.

```ts
export interface SearchResult {
  kind: "athlete" | "team" | "game";
  id: string;
  label: string;   // e.g. "Jane Doe", "Girls Soccer", "vs. Weston (10/12)"
  url: string;      // e.g. "/athlete/{id}", "/team/{id}", "/box-score/{id}"
}

export async function searchAthletesAndGames(query: string): Promise<SearchResult[]>;
```

**Behavior**:
- Empty/whitespace-only `query` → `[]`, no error (Edge Case).
- Matches `athlete.firstName`/`lastName` (concatenated, `ILIKE '%query%'`), `team` (via its formatted sport+gender label), and `game.opponent`, case-insensitive substring.
- Capped at 5 total results across all three kinds combined (FR-010, resolved in `/speckit-clarify`), ordered exact-prefix-match first.
- No pagination — a 6th+ match is simply not returned; the visitor refines their query instead (Assumptions: acceptable at this data scale).

**Callers**: `app/api/search/autocomplete/route.ts` (direct), `lib/ai-search/tools.ts`'s tool handlers (to resolve a name mentioned in a question to a specific athlete/team).
