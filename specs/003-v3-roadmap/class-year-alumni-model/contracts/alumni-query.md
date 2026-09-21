# Contract: Alumni Query (data layer only — no UI this pass)

New file: `lib/db/alumni.ts`.

```ts
export interface AlumnusHistory {
  athleteId: string;
  firstName: string;
  lastName: string;
  classYear: number;
  teams: { sport: SportName; gender: Gender; seasonLabel: string }[];
}

export async function getAlumniBySport(): Promise<Map<SportName, AlumnusHistory[]>>;
```

**Contract**: returns every athlete for whom `computeGrade(classYear, today)` evaluates to `{ kind: "alumni" }`, each with their full `roster_entry → team → season` history, grouped by `sport`. Athletes with no `classYear` set are excluded (cannot be confidently classified as alumni without it — FR-010 only promises this for athletes the migration/roster process has actually assigned a graduation year to).

**Consumer**: `design-overhaul`'s Public Alumni Page (User Story 5, FR-014) calls this function directly. This feature (`class-year-alumni-model`) is responsible only for the function existing and returning correct data — no route, no page is added here (spec.md's explicit "NOT in scope": the alumni page UI itself).

**Ordering**: within each sport's list, no ordering is contractually guaranteed by this function — the design-overhaul consumer sorts as its UI requires (e.g., by season, then name).
