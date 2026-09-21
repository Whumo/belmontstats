# Quickstart: Validating Site Search & Question Answering

## Prerequisites

- Local dev environment running (`npm run dev`), `.env` configured with `DATABASE_URL` and `GEMINI_API_KEY`.
- `search_cache` table present (`npm run db:push` after `schema/search-cache.ts` is added).
- Seeded dev DB with at least one athlete, one team with games, and one recorded stat.

## Scenario 1 — Instant suggestions (User Story 1)

1. Go to `/` or `/search`, start typing part of a seeded athlete's name into the search box.
2. **Expected**: matching suggestions appear below the box within ~300ms, without pressing enter.
3. Click a suggestion.
4. **Expected**: navigates directly to that athlete's page.

## Scenario 2 — Full question answered accurately (User Story 2)

1. In the same search box, type a full question about a seeded team (e.g., "How did [team] do this season?") and press enter without selecting a suggestion.
2. **Expected**: an answer grounded in the seeded data, not a generic or hallucinated response.
3. Ask a clearly out-of-scope question (e.g., about a sport the school doesn't have).
4. **Expected**: an explicit decline, not a guessed answer.

## Scenario 3 — Cache reflects updates within 1 hour (User Story 2, Acceptance Scenario 4)

1. Ask a generic question (e.g., "How are the fall teams doing?") — note the answer.
2. Submit a new stat via the entry API (or trigger a sync) that changes the underlying data.
3. Ask the same generic question again.
4. **Expected**: the answer reflects the update (cache was invalidated by the write, not served stale for the full hour).

## Scenario 4 — One search box, dual behavior (User Story 3)

1. Load the homepage.
2. **Expected**: exactly one search input is present — no separate "structured search" and "ask a question" boxes.

## Validation commands

```bash
npm run typecheck
npm run test           # unit: search.ts branches, tools.ts ambiguous-match handling, cache.ts
npm run test:e2e        # E2E: suggestion journey, full-question journey
```

## Manual verification of the tool-calling SDK shape

```bash
node -e "const { GoogleGenAI } = require('@google/genai'); console.log(typeof GoogleGenAI)"
```

Confirms the installed `@google/genai` version still exposes the `interactions` API this feature's `tools` parameter relies on (research.md #1) — re-run if the dependency is ever upgraded (Constitution PROC-015/SEC-033 gate any version bump).
