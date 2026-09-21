# Feature Specification: Site Search & Question Answering

**Feature Branch**: `003-v3-roadmap` (sub-feature: `search-architecture`)

**Created**: 2026-09-21

**Status**: Draft

**Input**: User description: "v3 roadmap Step 3 — rebuild search into a fast structured athlete/game/team lookup plus a fixed, accurate AI question-answering path, per docs/v3/v3-ceo-review.md and docs/v3/v3-step3-search-architecture-eng-review.md"

## Clarifications

### Session 2026-09-21

- Q: What's the maximum acceptable delay between a stats update (crew entry or automatic sync) and the cached general-answer summary reflecting it? → A: Within 1 hour
- Q: How many matching suggestions/results should be shown at most for a broad query? → A: 5 results
- Q: What's the target response time for instant search suggestions to appear after a keystroke? → A: Under 300ms

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find an athlete, team, or game instantly while typing (Priority: P1)

A visitor starts typing a name into the site's search box and sees matching athletes, teams, and games appear as suggestions immediately, before they finish typing or press enter. Selecting a suggestion takes them straight to that athlete's, team's, or game's page.

**Why this priority**: This is the most common search need (find a specific known person/team/game) and today has no dedicated fast path at all — it currently goes through the slow, unreliable AI path or doesn't exist. It delivers value with the least new capability required.

**Independent Test**: Can be fully tested by typing a partial name into the search box and confirming relevant suggestions appear quickly, and that selecting one navigates to the correct page.

**Acceptance Scenarios**:

1. **Given** a visitor is on any page with the search box, **When** they type part of an athlete's, team's, or game's name, **Then** matching suggestions appear below the box without needing to press enter.
2. **Given** suggestions are showing, **When** the visitor selects one, **Then** they are taken directly to that athlete's, team's, or game's page.
3. **Given** the visitor types a name matching multiple people or teams, **When** suggestions are shown, **Then** all reasonable matches appear so the visitor can pick the right one.
4. **Given** the visitor types quickly, **When** each keystroke would normally trigger a new lookup, **Then** the experience remains responsive and does not visibly stall or queue up.

---

### User Story 2 - Ask a stats question in plain language and get an accurate answer (Priority: P1)

A visitor types a full question about the school's teams, athletes, or results (for example, "how did the girls soccer team do this season?") instead of a name, and receives an answer that is accurate, based on real current data, and limited to what the site actually knows — rather than a slow response or one that confidently answers an unrelated or unanswerable question.

**Why this priority**: This is the feature's stated original purpose and current biggest pain point — today's answers are slow, expensive, and sometimes wrong or off-topic. Fixing this is as important as the instant-lookup story, so both share top priority.

**Independent Test**: Can be fully tested by submitting a real, in-scope question and confirming the answer reflects current data, and separately submitting a clearly out-of-scope question and confirming the system declines rather than guesses.

**Acceptance Scenarios**:

1. **Given** a visitor submits a full question without selecting a suggestion, **When** the question is answerable from the site's data, **Then** they receive an answer grounded in that current data.
2. **Given** a visitor asks about a name that matches more than one athlete, **When** the system answers, **Then** it considers all matching athletes rather than silently guessing one.
3. **Given** a visitor asks a question the site has no data to answer, **When** the system responds, **Then** it clearly declines rather than inventing an answer.
4. **Given** stats were updated (by crew data entry or automatic schedule/results sync) since the last time a similar general question was asked, **When** a visitor asks a general question again after up to 1 hour has passed, **Then** the answer reflects the update rather than a stale prior answer.

---

### User Story 3 - One search box, not two competing ones (Priority: P2)

A visitor sees a single search entry point on the homepage and search page that handles both instant name lookups and full-question search, rather than needing to figure out which of two separate boxes to use.

**Why this priority**: Important for a coherent experience, but it is a presentation/integration concern layered on top of Stories 1-2 rather than new capability of its own.

**Independent Test**: Can be fully tested by confirming the homepage and search page each present one input that produces suggestions while typing a name and routes to a full answer when a complete question is submitted.

**Acceptance Scenarios**:

1. **Given** a visitor is on the homepage, **When** they look for a way to search, **Then** they find exactly one search input, not multiple.
2. **Given** the visitor types a question rather than a name, **When** they submit without picking a suggestion, **Then** the question is routed to the question-answering path.

### Edge Cases

- What happens when the search box is submitted empty? No results and no error are shown.
- What happens when a typed query matches zero athletes, teams, or games? Suggestions area shows no matches rather than an error.
- What happens when a very large number of results would match (e.g., a common short name)? Results are capped at 5 rather than overwhelming the visitor.
- What happens if the AI question-answering path is temporarily unavailable? The existing degraded-response behavior is preserved; this feature does not need to introduce new failure handling beyond what exists today.
- How is instant-suggestion traffic (fires on every keystroke) kept from overwhelming the system the way full questions would? It is handled separately from full-question traffic so heavy typing doesn't affect question-answering availability.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide instant, as-you-type matching suggestions for athlete, team, and game names, appearing within 300ms of each keystroke.
- **FR-002**: Selecting a suggestion MUST take the visitor directly to the corresponding athlete's, team's, or game's page.
- **FR-003**: The homepage and search page MUST present a single search input that supports both instant suggestions and full-question search, not two separate search entry points.
- **FR-004**: Submitting a full question (without selecting a suggestion) MUST route to the question-answering experience rather than the instant-suggestion path.
- **FR-005**: The question-answering experience MUST base its answers on the site's actual current data rather than fixed/stale information.
- **FR-006**: When a name mentioned in a question matches more than one athlete, the system MUST account for all matching athletes rather than silently answering about only one.
- **FR-007**: When a question cannot be answered from the site's available data, the system MUST decline to answer rather than provide a guessed or fabricated response.
- **FR-008**: Answers to general questions MUST reflect stat/result updates made through any means the site supports (manual crew entry and automatic sync alike) within 1 hour of the update, not only one of them.
- **FR-009**: Instant-suggestion lookups MUST remain responsive under rapid, repeated typing and MUST NOT degrade the availability of full-question search.
- **FR-010**: The system MUST cap the number of matching suggestions/results shown for any query at 5.

### Key Entities *(include if feature involves data)*

- **Athlete**: A searchable person; matched by name for instant suggestions and referenced by name within full questions.
- **Team**: A searchable team/program; matched by name for instant suggestions and referenced within full questions.
- **Game**: A searchable scheduled or completed contest; matched for instant suggestions (e.g., by opponent/date) and referenced within full questions.
- **Answer/Season Summary**: The information basis the question-answering experience draws on to produce a general answer when no specific athlete/team/game is identified; must stay current with recorded stat/result changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Visitors see relevant name-match suggestions appear within 300ms of typing, with no visible lag.
- **SC-002**: A visitor looking for a specific, known athlete, team, or game can reach that page directly from a suggestion, without needing the AI question-answering path at all.
- **SC-003**: Visitors asking clearly out-of-scope questions receive an explicit decline rather than an incorrect or irrelevant answer, 100% of the time.
- **SC-004**: A general stats question answered after new results are recorded reflects those results within 1 hour, never staying stale longer than that.
- **SC-005**: The cost and response time of answering a specific, entity-focused question (e.g., "how many goals does [athlete] have?") is substantially reduced compared to today's experience.
- **SC-006**: Heavy as-you-type search activity does not cause full-question search to become slower or unavailable.

## Assumptions

- The underlying AI question-answering capability (the provider/model powering natural-language answers) stays in place; this feature changes what data and context it is given, not which AI capability it uses.
- The site's data scale (one school, a few hundred athletes) means result caps and response times can be generous without needing pagination or advanced ranking.
- A separate athlete/game/team search UI distinct from the unified search-and-ask box is out of scope; one input serves both purposes.
- Matching on partial/fuzzy name spelling (e.g., correcting typos) is not required for suggestions to be considered relevant; exact/substring matching is sufficient.
