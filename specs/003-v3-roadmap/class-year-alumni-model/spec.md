# Feature Specification: Class/Graduation-Year & Alumni Model

**Feature Branch**: `003-v3-roadmap` (sub-feature: `class-year-alumni-model`)

**Created**: 2026-09-21

**Status**: Draft

**Input**: User description: "v3 roadmap Step 2 — replace the manually-maintained grade field with a class/graduation-year model that computes grade automatically and identifies alumni, per docs/v3/v3-ceo-review.md and docs/v3/v3-step2-class-year-eng-review.md"

## Clarifications

### Session 2026-09-21

- Q: What range of graduation years should the system accept as valid when an admin enters one? → A: Current year − 60 to current year + 10 (very permissive, catches almost nothing)
- Q: On what calendar date each year should a student's grade automatically advance (and seniors flip to alumni)? → A: August 1 (fixed calendar date every year)
- Q: Is migrating existing (pre-feature) athlete records to have a graduation year part of this feature's scope, or a separate follow-up effort? → A: In scope. Existing athletes' graduation year is inferred from their currently stored grade, assuming that stored grade reflects the 2025-26 school year.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Grade stays correct without manual upkeep (Priority: P1)

An admin adds or edits an athlete's roster entry by entering the athlete's graduation (class) year instead of typing a grade level. The athlete's grade level is then always shown correctly for the current school year, automatically, with no admin action required at the start of each new year.

**Why this priority**: Today an admin must remember to manually bump every athlete's grade every fall; nothing enforces it. This is the root cause the whole feature exists to fix, and it affects every athlete record going forward.

**Independent Test**: Can be fully tested by entering a class year for an athlete, confirming the displayed grade is correct today, then advancing the system date past the school-year rollover point and confirming the displayed grade advances automatically with no further admin input.

**Acceptance Scenarios**:

1. **Given** an admin is adding a new roster entry, **When** they enter the athlete's graduation year, **Then** the athlete's current grade level is shown immediately, computed from that year.
2. **Given** an athlete already has a graduation year on record, **When** an admin opens that athlete's edit form, **Then** the grade field is shown as a computed, non-editable value rather than an editable field that could silently be ignored.
3. **Given** the school year rolls over (August 1 passes), **When** any admin next views that athlete's record, **Then** the displayed grade has advanced automatically without anyone editing the record.
4. **Given** an athlete's graduation year has already passed, **When** their grade is computed, **Then** they are identified as an alumnus rather than shown an out-of-range or negative grade.

---

### User Story 2 - Historical athletes get the same tracking when resolved (Priority: P2)

An admin resolving an unmatched historical athlete during backfill review enters that athlete's graduation year at the same time as creating the record, so newly created historical athletes are tracked the same way as athletes added through normal roster entry.

**Why this priority**: Backfill review is a live, ongoing admin flow that creates new athlete records on a regular basis. Leaving it out would mean every future backfill-created athlete permanently lacks the new tracking, undermining the fix for as long as backfill review keeps being used.

**Independent Test**: Can be fully tested by resolving a pending backfill match into a new athlete record, entering a graduation year during that flow, and confirming the resulting athlete record computes grade the same way as one created through ordinary roster entry.

**Acceptance Scenarios**:

1. **Given** an admin is resolving a pending backfill athlete with no existing roster match, **When** they create the new athlete record, **Then** they are able to enter a graduation year as part of that same action.
2. **Given** a historical athlete was created through backfill review before this capability existed, **When** their grade is displayed, **Then** the system falls back to their previously recorded grade rather than showing missing or broken data.

---

### User Story 3 - Duplicate athletes are matched on a stable identity, not a value that drifts yearly (Priority: P3)

When the system checks whether a newly entered athlete might already exist on record, it compares graduation year rather than current grade level, so two different real students who happen to share a name and are momentarily in the same grade are not incorrectly treated as the same person, and the same real student is still correctly recognized across multiple entries.

**Why this priority**: This is a real, already-existing correctness gap (current grade drifts every year, so matching on it degrades over time), but it is lower-impact day to day than Stories 1-2 since it only affects the rarer case of potential duplicate entries.

**Independent Test**: Can be fully tested by entering two different athletes with the same name and the same current grade but different graduation years, and confirming the system does not flag them as a likely duplicate of each other.

**Acceptance Scenarios**:

1. **Given** two different athletes share a name and are currently in the same grade but have different graduation years, **When** an admin enters one of them, **Then** the system does not flag it as a likely duplicate of the other.
2. **Given** the same athlete is entered on a second team/sport roster, **When** the system checks for a possible existing match, **Then** it correctly identifies the existing record using graduation year.

### Edge Cases

- What happens when an admin enters a graduation year that is unreasonably far in the past or future? The system rejects it with an inline error rather than accepting a nonsensical value.
- How does the system handle an athlete record that predates this feature and has no graduation year on file? It falls back to the previously stored grade until an admin sets a graduation year.
- What happens exactly on August 1 itself? Grade computation treats August 1 as the first day the new grade (or alumni status) applies.
- What happens when a backfill-review record cannot be confidently matched to a current graduation year? It is routed for manual admin entry rather than left blank or guessed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admins MUST be able to enter a graduation (class) year for an athlete when adding or editing a roster entry.
- **FR-002**: The system MUST compute an athlete's current grade level automatically from their graduation year and the current date, without requiring manual admin updates.
- **FR-003**: Once an athlete has a graduation year on record, the system MUST treat computed grade as the single source of truth for that athlete; manual grade edits on such an athlete MUST have no effect and MUST NOT be presented as if they do.
- **FR-004**: The system MUST identify athletes whose graduation year has passed as alumni rather than displaying an invalid or out-of-range grade.
- **FR-005**: For athletes with no graduation year on record, the system MUST continue to display their previously stored grade.
- **FR-006**: The system MUST validate that an entered graduation year falls between 60 years in the past and 10 years in the future (relative to the current date) and reject values outside that range with a clear, inline explanation.
- **FR-007**: Admins resolving a pending historical (backfill) athlete match into a new athlete record MUST be able to enter a graduation year as part of that same action.
- **FR-008**: The system MUST apply the school-year rollover on August 1 each year, consistently and automatically for every athlete, without any per-athlete manual trigger.
- **FR-009**: When checking whether a newly entered athlete may already exist on record, the system MUST compare graduation year rather than current grade level.
- **FR-010**: The system MUST make available, for every alumnus, their full history of teams/sports and seasons played, grouped by sport, so that a future public-facing alumni listing can be built on top of it.
- **FR-011**: The system MUST perform a one-time migration that infers a graduation year for every existing athlete from their currently stored grade, assuming that stored grade correctly reflects the 2025-26 school year.

### Key Entities *(include if feature involves data)*

- **Athlete**: A person tracked by the app across one or more teams/seasons. Gains a graduation year attribute; grade level and alumni status are derived from it rather than stored and manually maintained. Athletes without a graduation year retain their previously stored grade.
- **Roster Entry**: An athlete's participation record on a specific team/season. Carries no new attributes itself, but is where an admin enters an athlete's graduation year during add/edit.
- **Pending Historical Match (Backfill Review)**: An unresolved historical result the admin is reconciling against existing athletes. When resolved into a brand-new athlete, now also captures a graduation year.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admins no longer need to perform any manual, once-a-year action to keep any athlete's displayed grade level correct.
- **SC-002**: 100% of new athlete records created going forward (through either roster entry or backfill review) include a graduation year at creation time.
- **SC-003**: False duplicate-athlete matches caused solely by two different students sharing a current grade level no longer occur for athletes with a graduation year on record.
- **SC-004**: An admin can determine, at a glance, which athletes on a team's roster have graduated, without checking any record outside the app.
- **SC-005**: Every graduated athlete's season and sport history is available in a form ready to support a public alumni listing, without further data modeling work.

## Assumptions

- The annual grade/alumni rollover happens on a single fixed calendar date, August 1 (rather than each season's actual first day of class); the small resulting inaccuracy relative to the school's real calendar is acceptable.
- Athlete records created before this feature ships are migrated as part of this feature (FR-011), with graduation year inferred from each athlete's currently stored grade under the assumption that grade was recorded for the 2025-26 school year; any athlete record whose stored grade actually predates 2025-26 will get an incorrectly inferred graduation year from this migration, a known, accepted limitation. Records somehow still missing a graduation year after migration fall back to their stored grade.
- Public display of grade/class year beyond a future alumni listing (e.g., on box scores or athlete pages) is out of scope for this feature.
- The actual public-facing alumni page itself is a separate sub-feature (see `../design-overhaul/spec.md`, User Story 5); this feature is responsible only for the underlying graduation-year tracking and the data needed to support that page.
- Only one admin role exists; no distinction between admin permission levels is introduced by this feature.
