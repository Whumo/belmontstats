# Contract: Admin Authentication & Game Management

**Maps to**: FR-008, research.md #1 (admin auth), research.md #2 (audit trail)

## `POST /admin/login` (Server Action)

### Request

```json
{ "secret": "admin-password" }
```

### Success

- Sets an httpOnly, signed session cookie (no session table — see
  data-model.md AdminSession).
- Redirects to `/admin/games`.

### Failure

- `401 InvalidAdminSecretError` → generic "incorrect password" message (no
  distinction between "wrong password" and "no such admin" — there's only
  one admin).
- Rate-limited the same way as PIN attempts (research.md #3) to prevent
  brute-forcing the admin secret.

## `GET /admin/games` (Server Component, session-protected)

Every route under `/admin/*` checks the session cookie in the route's
layout AND again in each server action/route handler (defense in depth,
research.md #1). An invalid/missing session redirects to `/admin/login`.

### Response (page data)

```json
{
  "games": [
    {
      "id": "uuid",
      "team": "Girls Cross Country",
      "opponent": "...",
      "date": "...",
      "gameStatus": "awaiting_stats"
    }
  ]
}
```

Grouped/filterable by `gameStatus` per FR-008/eng-review Section 8.

## `POST /api/admin/games/[gameId]/revoke-pin` (session-protected)

### Success Response

```json
{ "gameId": "uuid", "newPin": "567890" }
```

- Immediately invalidates the old PIN (`pin_revoked` set, then a new
  `pin_hash` generated) — FR-008: "any further attempt to submit or edit
  ... using the old code is rejected."
- Logged in `ContributionRecord`-style audit fashion (action: `revoke`,
  actor: `admin`, resource: the game ID, IP, timestamp) per ARCH-002.

### Failure

- `401` if session invalid (same as above).
- `404` if `gameId` doesn't exist.
