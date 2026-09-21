# Contract: Box-Score Submission / Edit

**Endpoint**: `POST /api/entry/[gameId]` (or equivalent server action)

**Maps to**: FR-005, FR-006, FR-007, FR-009 through FR-012, FR-016, FR-027

## Request

```json
{
  "pin": "123456",
  "contributorName": "J. Smith",
  "stats": [{ "athleteId": "uuid", "statFields": { "goals": 2, "assists": 1 } }]
}
```

## Validation (in order)

1. `pin` matches the game's stored `pin_hash` and the game's `pin_revoked`
   is `false` → else `403 InvalidPinError`. **No rate limiting on PIN
   attempts** (AMENDED 2026-09-07, founder direction) — the 6-digit code
   space is the sole defense against guessing (spec.md FR-007).
2. `stats` is non-empty → else `400 EmptySubmissionError`
3. Each `statFields` entry matches the sport's expected shape/types → else
   `400 StatValidationError` (field-level detail returned so the form can
   highlight the specific bad field)

## Success Response

```json
{
  "gameId": "uuid",
  "gameStatus": "stats_submitted",
  "contributionId": "uuid"
}
```

- All stat rows for this submission are written in one DB transaction
  (ARCH-005/006) — partial failure leaves zero rows written.
- Resubmission with the same `pin` is treated as an **edit**: existing stat
  rows for this game are replaced (upserted), `gameStatus` becomes
  `corrected`, and a new `ContributionRecord` is appended with
  `action: "edit"`.
- Concurrent submissions to the same game: last write wins (FR-027) — no
  conflict error is returned to a "losing" concurrent request; both
  requests succeed, and the `ContributionRecord` history shows both.

## Failure Responses

| Status | Error                   | User-visible message                                                | Client behavior                                                         |
| ------ | ----------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 403    | InvalidPinError         | "This link is invalid or expired"                                   | Show error, do not clear entered stats yet                              |
| 400    | EmptySubmissionError    | "Enter at least one statistic before submitting"                    | Keep form state, inline message                                         |
| 400    | StatValidationError     | Field-specific inline error                                         | Keep form state, highlight field                                        |
| 409*   | TransactionAbortedError | "Something went wrong saving — nothing was saved, please try again" | Retry once automatically, then show message; preserve entered form data |

*Transient — the server retries once internally before surfacing this to
the client (per `docs/v1/v1-eng-review.md` Section 2 decision).
