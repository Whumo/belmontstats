# Contract: Autocomplete API

New route: `app/api/search/autocomplete/route.ts`.

## `GET /api/search/autocomplete?q={query}`

**Request**: query string `q`, the partial text typed so far.

**Response** (200):

```json
{ "results": [{ "kind": "athlete", "id": "...", "label": "Jane Doe", "url": "/athlete/..." }] }
```

**Response** (429, rate limited):

```json
{ "error": "RateLimited", "message": "Too many attempts, try again in a few minutes" }
```

**Behavior** (thin handler per ARCH-001, mirrors `app/api/search/route.ts`'s existing shape):
1. Rate-limit check via `assertNotRateLimited("autocomplete", ip, autocompleteRule)` — a new, separate rule from the existing `searchRule` (research.md #5), sized for per-keystroke traffic (e.g., 60 requests/minute per IP — generous enough that normal typing never trips it, still bounded).
2. Calls `searchAthletesAndGames(q)`.
3. Returns results, capped at 5 (FR-010).

**Non-goals**: this route does not touch the AI question-answering path at all — it is purely the structured-lookup path (User Story 4). A full question submitted through this endpoint would simply return zero or irrelevant matches, not an AI answer; the client-side search form is responsible for routing a submitted full question to `/api/search` instead (FR-004).
