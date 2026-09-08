# Contract: Natural-Language Search

**Endpoint**: `POST /api/search`

**Maps to**: FR-020, FR-021, FR-022, User Story 4

## Request

```json
{ "question": "How many goals did Jane Doe score this season?" }
```

## Behavior

1. Rate limit check per visitor (research.md #3) → `429` if exceeded.
2. Fetch relevant public data via the same Drizzle queries the public pages
   use (schedules, box scores, rosters, rollups) — **never** PIN hashes,
   admin session data, or `ContributionRecord.contributor_name`/`ip_address`
   (FR-021).
3. Pass the question + fetched data directly into a Gemini Flash prompt
   (research.md #5 — no RAG pipeline).
4. Parse the response for a grounded answer plus which underlying
   record(s) it drew from, to construct a source link.

## Success Response

```json
{
  "answer": "Jane Doe has scored 6 goals across 5 recorded games this season.",
  "sourceUrl": "/athlete/uuid"
}
```

- If the question references data that doesn't exist (a sport outside v1
  scope, a nonexistent athlete), the answer explicitly says so rather than
  inventing a number (Acceptance Scenario 2, User Story 4).

## Failure Responses

| Status | Error                    | User-visible message                                                   |
| ------ | ------------------------ | ---------------------------------------------------------------------- |
| 429    | RateLimitedError         | "Search is temporarily unavailable — try again in a few minutes"       |
| 502    | AISearchUnavailableError | "Search is temporarily unavailable" (Gemini API error/quota exhausted) |
