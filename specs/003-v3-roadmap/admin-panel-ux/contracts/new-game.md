# Contract: Manual New Game Creation

## `POST /api/admin/games` (NEW)

**Request**: `{ teamId: string; opponent: string; date: string; homeAway: "home" | "away" }`

**Response** (201): `{ gameId: string; pin: string }` — a fresh PIN is generated for the new game (same `generatePin()`/`hashPin()` pair `revokeAndReissuePin()` already uses). (409): duplicate — `{ error: "DuplicateGame", message: "A game already exists for this team, date, and opponent" }`. (400): validation error (blank opponent, invalid date).

**Behavior**: `lib/db/admin-games.ts`'s new `createGame()`:
1. Calls `gameAlreadyExists(teamId, date, opponent)` (reused from `lib/scraper/maxpreps-backfill.ts`, research.md #4) — if true, returns the 409 without inserting.
2. Otherwise, one transaction: inserts the `game` row with a freshly generated PIN, writes a `contributionRecord` (`action: "create"`, reusing the existing action value — same class of mutation as roster-entry creation).
3. `safeRevalidatePath` for the games list.

**Race handling** (Edge Case): if the MaxPreps sync creates the same game moments after (or before) a manual creation, `gameAlreadyExists()`'s check at write time catches it as a duplicate-skip on whichever writer runs second — consistent with the sync's own existing idempotent design, not a new race-handling mechanism.
