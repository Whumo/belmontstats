# Feature Specification: Public Site Design Overhaul

**Feature Branch**: `003-v3-roadmap` (sub-feature: `design-overhaul`)

**Created**: 2026-09-21

**Status**: Draft

**Input**: User description: "v3 roadmap Step 4 — team page redesign, sitewide mobile-friendly pass, result formatting, pill/button shading audit, and three new pages (athlete career profile, program history, alumni), per docs/v3/v3-ceo-review.md and docs/v3/v3-step4-design-overhaul-plan.md"

## Clarifications

### Session 2026-09-21

- Q: What minimum size should every clickable/tappable element meet? → A: 44×44px minimum
- Q: What pixel width should divide "phone-width" (single-column) layout from "desktop-width" (multi-column) layout? → A: 860px (matches the team-page 2-column wireframe already designed)
- Q: What minimum contrast standard must the win/loss/tie color treatment meet? → A: WCAG AA for normal text (4.5:1 minimum contrast)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See how a team is doing at a glance (Priority: P1)

A visitor opens a team's page and immediately sees the team's most recent result or next upcoming game, without scrolling through the full schedule, and can browse the season's schedule and roster with every game's date, opponent, result, and status clearly separated instead of running together.

**Why this priority**: The team page is the highest-traffic page on the site and currently the most visibly broken (its schedule rows cram a link, status pill, and edit button into one wrapping container). Fixing it delivers the most value to the most visitors.

**Independent Test**: Can be fully tested by opening a team page and confirming a result/next-game summary appears above the schedule, and that no schedule row's text and controls visually overlap or wrap into each other at any screen width.

**Acceptance Scenarios**:

1. **Given** a visitor opens a team's page, **When** the page loads, **Then** the team's most recent result or next game is visible before any scrolling is needed.
2. **Given** a visitor is viewing a team's schedule, **When** they look at any game row, **Then** the date/opponent, the result, and any status or action control are visually distinct and never overlap or wrap into one another.
3. **Given** a visitor wants to see a different season, **When** they select it from the available list, **Then** that season's schedule and roster are shown without leaving the page.
4. **Given** a team has no games yet in the selected season, **When** the visitor views the page, **Then** a clear "no games yet" message is shown instead of a blank or broken-looking area.

---

### User Story 2 - Comfortably use the site on a phone (Priority: P1)

A visitor on a mobile phone can use any public page — home, a team page, a box score, an athlete page, or search — without horizontal scrolling, overlapping text, or undersized tap targets, while a visitor on a larger screen sees the extra space used meaningfully (for example, schedule and roster shown side by side) rather than just a wider version of the mobile layout.

**Why this priority**: Mobile use is the primary real-world context for this app, and today's coverage is thin and inconsistent across pages. This affects every visitor on every page, making it as high-priority as the team page fix.

**Independent Test**: Can be fully tested by loading each existing public page at a phone-sized width and confirming no horizontal scrolling or overlapping content, then loading the same page at a desktop width and confirming it uses the extra space with more than a simple centered single column.

**Acceptance Scenarios**:

1. **Given** a visitor loads any public page on a narrow (phone-width) screen, **When** they browse it, **Then** all content fits in a single readable column with no horizontal scrolling.
2. **Given** a visitor loads a team page on a wide (desktop) screen, **When** they view it, **Then** schedule and roster are shown side by side rather than stacked in a single narrow column.
3. **Given** a visitor is on a phone viewing a team page, **When** they want to reach the roster, **Then** they can jump to it directly rather than scrolling past a long schedule first.
4. **Given** any clickable element (button, link styled as a button, pill) appears on a public page, **When** a visitor taps it on a touchscreen, **Then** the tap target is at least 44×44px.

---

### User Story 3 - View an athlete's full career at a glance (Priority: P2)

A visitor opens an athlete's career profile page and sees that athlete's complete statistics across every season and every sport they've played at the school, in one place.

**Why this priority**: Serves a real, previously-requested use case (recruiting/press) and reuses existing data, but is a new page rather than a fix to something broken — lower urgency than Stories 1-2.

**Independent Test**: Can be fully tested by opening the career profile page for an athlete who has played more than one sport or season and confirming stats from every sport/season they've played appear on that one page.

**Acceptance Scenarios**:

1. **Given** an athlete has played multiple sports and/or seasons, **When** a visitor opens their career profile page, **Then** stats from every sport and season they've played are shown.
2. **Given** an athlete has played only one season, **When** a visitor opens their career profile page, **Then** the page reads as complete rather than as a stub or "coming soon" placeholder.

---

### User Story 4 - See a team's multi-year history (Priority: P2)

A visitor opens a team/program's history page and sees that program's win/loss record for every season on record, season by season, with a way to jump into any specific season's full schedule.

**Why this priority**: Complements the career profile page with a program-level (rather than athlete-level) view; similar new-page priority.

**Independent Test**: Can be fully tested by opening a program's history page and confirming every recorded season for that team appears with its record, and that selecting a season navigates to that season's schedule.

**Acceptance Scenarios**:

1. **Given** a team/program has multiple recorded seasons, **When** a visitor opens its history page, **Then** every season's record is listed.
2. **Given** a team/program has only one or two recorded seasons, **When** a visitor opens its history page, **Then** a positive, "more history coming" style message is shown rather than a mostly-empty table that looks broken.

---

### User Story 5 - Browse alumni by sport and season (Priority: P3)

A visitor opens a public alumni listing and sees past athletes grouped by the sport they played and the seasons in which they played it.

**Why this priority**: Depends on the class-year/alumni data model shipping first (see `../class-year-alumni-model/spec.md`) and is the newest, least-established of the three new pages — appropriately lowest priority among the new pages.

**Independent Test**: Can be fully tested by opening the alumni page and confirming graduated athletes appear grouped by sport, with the seasons each played shown under their name.

**Acceptance Scenarios**:

1. **Given** the site has graduated athletes on record, **When** a visitor opens the alumni page, **Then** those athletes are grouped by the sport(s) they played, with their seasons shown.
2. **Given** very few athletes have graduated yet, **When** a visitor opens the alumni page, **Then** a positive, "check back later" style message is shown rather than a near-empty page that looks broken.

### Edge Cases

- What happens when a team has zero games in the currently selected season? A dedicated empty state is shown ("No games yet this season") instead of a blank schedule area.
- What happens when an opponent's name includes redundant location text (e.g., a state abbreviation) that matches the home school's own state? It is suppressed as redundant; genuinely out-of-state opponents keep their location shown. This formatting is applied consistently everywhere an opponent name is shown (team pages, box scores, search results, and the new pages), not just in one place.
- What happens when a roster entry has no jersey number on file? A documented fallback avatar is shown instead of an empty circle or a broken-image icon.
- What happens when a time-based result (track/cross-country) is displayed? It is shown in a readable minutes:seconds format rather than a raw decimal number.
- What happens when a clickable pill or button-styled element hasn't yet been reviewed for visual treatment? It is either given a real shaded/emphasized treatment or an explicit, deliberate low-emphasis style — never left unstyled purely by omission.
- What happens while a visitor is switching seasons on a team page and the new season's data hasn't loaded yet? A clear loading indication is shown rather than the page appearing frozen or the old season's data misleadingly lingering.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A team page MUST show the team's most recent result or next scheduled game above the full schedule, visible without scrolling.
- **FR-002**: A team page's schedule rows MUST visually separate game information, result, and status/action controls such that none of them overlap or wrap into one another at any supported screen width.
- **FR-003**: A team page MUST let a visitor select a different season and view that season's schedule and roster without navigating to a separate page.
- **FR-004**: Every existing public page (home, team, box score, athlete, search) MUST present a single, non-scrolling-horizontally column of content on screens narrower than 860px.
- **FR-005**: On screens 860px wide or wider, the team page MUST present schedule and roster side by side rather than as a single wide column.
- **FR-006**: On phone-width screens, a team page MUST offer a way to jump directly to the roster without scrolling past the full schedule.
- **FR-007**: Every clickable element on public pages MUST meet a minimum touch-target size of 44×44px.
- **FR-008**: Opponent names MUST be formatted consistently everywhere they are displayed across the public site, suppressing redundant in-state location text while preserving it for out-of-state opponents.
- **FR-009**: Win, loss, and tie results MUST be visually distinguished from one another using a color treatment meeting WCAG AA contrast (4.5:1 minimum) for normal text.
- **FR-010**: Time-based results (e.g., track and cross-country times) MUST be displayed in a readable minutes:seconds format rather than as a raw number.
- **FR-011**: Every pill- or button-styled clickable element sitewide MUST have an intentional visual treatment — either meaningfully shaded/emphasized, or explicitly, deliberately low-emphasis — with none left unstyled by omission.
- **FR-012**: The system MUST provide an athlete career profile page showing that athlete's statistics across every season and sport they have played, on one page.
- **FR-013**: The system MUST provide a team/program history page showing that program's season-by-season record across every recorded season, with navigation into any individual season's schedule.
- **FR-014**: The system MUST provide a public alumni listing showing graduated athletes grouped by sport, with the seasons each athlete played shown.
- **FR-015**: Pages with little or no historical data (program history, alumni) MUST show a positive, inviting message rather than an empty-looking or broken-looking display.
- **FR-016**: When a visitor switches seasons on a team page, the system MUST show a clear loading indication until the new season's data is ready.

### Key Entities *(include if feature involves data)*

- **Team/Season**: A specific team's participation in one sport for one school year; the unit a team page's season selector switches between.
- **Game**: A scheduled or completed contest belonging to a team/season; shown in schedule rows with date, opponent, result, and status.
- **Athlete**: A person whose multi-season, multi-sport statistics are aggregated for the career profile page and whose graduation status determines alumni-page inclusion.
- **Roster Entry**: An athlete's participation on a specific team/season, including jersey number where available.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can determine "how is this team doing" within 5 seconds of a team page loading, without scrolling.
- **SC-002**: Visitors on mobile devices can complete common tasks (check a schedule, check a roster, search) on any public page without horizontal scrolling or visually overlapping content.
- **SC-003**: 100% of opponent names displayed anywhere on the public site follow the same formatting rule.
- **SC-004**: Time-based results are shown in a format visitors can read directly, with zero instances of a raw unformatted number being displayed.
- **SC-005**: Every clickable element sitewide meets the 44×44px minimum touch-target size, with zero known exceptions left unaddressed.
- **SC-006**: The three new pages (career profile, program history, alumni) remain legible and inviting even for an athlete or program with only one season of recorded history.

## Assumptions

- The site remains light-mode only; no dark-mode treatment is introduced by this feature.
- The alumni listing depends on graduation-year/alumni tracking existing as a prerequisite (see `../class-year-alumni-model/spec.md`); if that data is not yet available for a given athlete, the page falls back to showing current grade rather than failing to render.
- Exact desktop-width layouts for pages beyond the team page (home, box score, athlete profile) are expected to follow the same general single-column-mobile/multi-part-desktop policy established here, with their specific arrangements refined during implementation.
- A full sweep auditing every existing pill/button-styled element sitewide is treated as part of this feature's scope, not deferred to a separate initiative.
