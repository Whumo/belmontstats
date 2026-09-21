# Contract: Game Edit Panel & PIN Management

## `PATCH /api/admin/games/[gameId]` (NEW)

**Request**: `{ opponent?: string; date?: string; homeAway?: "home" | "away" }`

**Response** (200): updated `AdminGameRow`. (400): validation error, inline field message (e.g., blank opponent). (404): game not found.

**Behavior**: `lib/db/admin-games.ts`'s new `editGame()` — one transaction, updates the changed fields, writes a `contributionRecord` (`action: "edit"`, reusing the existing action value — this is the same kind of edit `editRosterEntry()` already audits). Calls `safeRevalidatePath` for the games list.

## `POST /api/admin/games/[gameId]/revoke-pin` (EXISTING — reused as "Regenerate")

Unchanged — already implements `revokeAndReissuePin()`. The UI relabels this action "Regenerate" (safe, primary) per the spec's visual-hierarchy requirement (FR-006/FR-007); no backend change.

## `POST /api/admin/games/[gameId]/revoke` (NEW — true revoke, no reissue)

**Request**: no body (the confirmation happens client-side before this call fires).

**Response** (200): `{ gameId: string }`. (404): game not found.

**Behavior**: `lib/db/admin-games.ts`'s new `revokePin()` — sets `pinRevoked: true`, does NOT replace `pinHash` (the crew's current code stops working; no new one is issued). Writes a `contributionRecord` with the new `pin_revoke` action (research.md #1, data-model.md). One transaction, same shape as `revokeAndReissuePin()` minus the reissue step.

**Client contract** (FR-007): the "Revoke" button is visually secondary to "Regenerate" and only fires this endpoint after an explicit confirmation dialog stating "no valid access code... crew won't be able to enter data... cannot be undone" — never a single-click action.
