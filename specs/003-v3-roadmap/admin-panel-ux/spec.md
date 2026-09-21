# Feature Specification: Admin Panel UX Improvements

**Feature Branch**: `003-v3-roadmap` (sub-feature: `admin-panel-ux`)

**Created**: 2026-09-21

**Status**: Draft

**Input**: User description: "v3 roadmap Step 5 — per-game edit view with visible PIN status, manual new-game creation, admin breadcrumb+logout, and backfill-review add-all/needs-review, per docs/v3/v3-ceo-review.md and docs/v3/v3-step5-admin-panel-ux-plan.md"

## Clarifications

### Session 2026-09-21

- Q: Should admin mutations in this feature (game edit, PIN regenerate/revoke, new game creation, bulk athlete approval) be recorded in an audit trail (who did what, when)? → A: Yes — every mutation in this feature must write an audit entry (actor, action, resource, timestamp), per project constitution rule ARCH-002.
- Q: Is there a maximum number of pending athletes that can be committed in a single "Add All" bulk approval action? → A: No cap — commit however many are in the "looks fine" group at once.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Edit a game's details without leaving the games list (Priority: P1)

An admin viewing the admin games list opens an edit view for a specific game directly from that list, updates its opponent, date, or home/away status, and saves — without navigating to a separate page.

**Why this priority**: Today there is no way to edit a game's details at all once created; this is a basic, frequently-needed admin capability that everything else in this feature builds around.

**Independent Test**: Can be fully tested by opening the edit view for an existing game, changing its opponent or date, saving, and confirming the games list reflects the change immediately.

**Acceptance Scenarios**:

1. **Given** an admin is viewing the games list, **When** they choose to edit a specific game, **Then** an edit view opens showing that game's opponent, date, and home/away status.
2. **Given** the admin changes a field and saves, **When** the save completes successfully, **Then** the edit view closes and the games list reflects the updated information immediately.
3. **Given** the admin enters an invalid value (e.g., a blank opponent), **When** they attempt to save, **Then** a clear inline error is shown without losing the rest of what they entered.
4. **Given** a save is in progress, **When** the admin is waiting, **Then** the interface clearly shows a saving/pending state.

---

### User Story 2 - See and safely manage a game's access PIN (Priority: P1)

An admin sees each game's PIN status (active or revoked) directly on the games list, can safely regenerate a PIN as the default action, and can only revoke a PIN outright after an explicit confirmation that states what will break.

**Why this priority**: PIN status directly gates whether the stats crew can enter data for a game; getting this wrong (as the original design draft did) risks locking the crew out with no recovery path. This is a safety-critical part of the same edit flow as Story 1.

**Independent Test**: Can be fully tested by confirming PIN status is visible on the games list without opening the edit view, regenerating a PIN and confirming the game remains accessible, and attempting to revoke a PIN and confirming a clear warning must be acknowledged first.

**Acceptance Scenarios**:

1. **Given** an admin is viewing the games list, **When** they look at any game's row, **Then** that game's PIN status (active/revoked) is visible without opening the edit view.
2. **Given** an admin wants to issue a fresh PIN, **When** they choose to regenerate it, **Then** a new valid PIN is issued and the game remains accessible to the stats crew throughout.
3. **Given** an admin chooses to revoke a game's PIN without reissuing one, **When** they take that action, **Then** they must explicitly confirm a warning stating that the stats crew will lose access and that the action cannot be undone before it takes effect.
4. **Given** the two PIN actions (regenerate vs. revoke) are both available, **When** an admin views them, **Then** the safe action (regenerate) reads as the primary option and the dangerous action (revoke) reads as visually secondary.

---

### User Story 3 - Manually create a game that wasn't captured automatically (Priority: P2)

An admin creates a new game by hand — for a scrimmage, a non-standard opponent, or any game the automatic schedule sync missed — by entering the team, opponent, date, and home/away status, without needing it to originate from schedule sync.

**Why this priority**: A real, previously-missing capability (no way existed to manually create a game at all), but less frequently needed day-to-day than editing/PIN management.

**Independent Test**: Can be fully tested by manually creating a new game with a team, opponent, and date, and confirming it appears correctly on the games list and is usable by the stats crew like any synced game.

**Acceptance Scenarios**:

1. **Given** an admin wants to add a game the sync didn't capture, **When** they use the new-game action, **Then** they can enter team, opponent, date, and home/away status and create the game.
2. **Given** a game already exists for the same team, date, and opponent (whether created by sync or manually), **When** an admin attempts to create a matching duplicate, **Then** the system prevents the duplicate rather than creating a second copy.

---

### User Story 4 - Navigate the admin section and log out clearly (Priority: P2)

An admin using any admin page can always see a way to log out, styled distinctly from the regular section navigation links, and the public site shows an entry point into the admin section only to visitors with a valid admin session.

**Why this priority**: A basic usability and access-clarity gap in the existing admin experience; important but not blocking the higher-priority game-management flows above.

**Independent Test**: Can be fully tested by confirming a logout action is visible and distinct on every admin page, that using it ends the admin session, and that the admin entry point is not shown to a visitor without a valid session.

**Acceptance Scenarios**:

1. **Given** an admin is on any admin page, **When** they look at the navigation, **Then** a logout action is visible and styled distinctly from the regular section links.
2. **Given** an admin uses the logout action, **When** it completes, **Then** their admin session ends and they are returned to the login page.
3. **Given** a visitor without a valid admin session views the public site, **When** the page loads, **Then** no admin entry point is shown to them.
4. **Given** a visitor with a valid admin session views the public site, **When** the page loads, **Then** an entry point into the admin section is shown to them.

---

### User Story 5 - Bulk-approve confident historical athlete matches (Priority: P3)

An admin reviewing pending historical athlete matches from a bulk import sees them split into a "looks fine" group (safe to approve all at once, each with a confidently determined grade) and a "needs review" group (requiring individual manual attention), and can approve the entire "looks fine" group with one confirmed action instead of approving each one individually.

**Why this priority**: Saves real admin time on a recurring bulk workflow, but is lower-frequency and lower-risk than the game-management stories above, and depends on the grade-inference logic being trustworthy before it delivers value.

**Independent Test**: Can be fully tested by triggering a backfill review batch that includes both a clean, high-confidence match and an ambiguous one, and confirming the clean one appears in "looks fine" with a correctly inferred grade while the ambiguous one appears in "needs review."

**Acceptance Scenarios**:

1. **Given** a batch of pending historical athlete matches, **When** an admin reviews them, **Then** each is sorted into either "looks fine" or "needs review" based on how confidently its details (including grade) can be determined.
2. **Given** an athlete's grade for a pending match can be reliably determined from their current roster record, **When** it is placed in "looks fine," **Then** its inferred grade is shown plainly rather than requiring manual entry.
3. **Given** an athlete's grade cannot be reliably determined, **When** it is reviewed, **Then** it is placed in "needs review" for manual grade entry rather than defaulted to any assumed value.
4. **Given** the admin wants to approve every "looks fine" match at once, **When** they trigger the bulk action, **Then** they must confirm once before the batch is committed.
5. **Given** a bulk approval is in progress, **When** the admin is waiting, **Then** the interface clearly shows an in-progress state.

### Edge Cases

- What happens if an admin attempts to revoke a game's PIN without reissuing one? They must pass an explicit confirmation describing the consequence before the action takes effect; it can never happen from a single accidental click.
- What happens if a manually created game would duplicate one already created by automatic sync (or vice versa, racing it)? The duplicate is prevented using the same identifying details (team, date, opponent) regardless of which path created the original.
- What happens if an edit or new-game save fails (e.g., a network problem)? An inline error is shown and the panel stays open with the admin's entered data intact — nothing already typed is lost.
- What happens if a bulk "looks fine" approval partially fails partway through? Each row's individual outcome (succeeded or failed) is reported rather than an all-or-nothing silent failure.
- What happens if an admin's session expires while they are using an admin page? Any action they take that requires a valid session redirects them to log in again, consistent with existing session-expiry behavior.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admins MUST be able to open an edit view for any existing game directly from the games list.
- **FR-002**: The edit view MUST let an admin update a game's opponent, date, and home/away status, and save those changes.
- **FR-003**: A successful save MUST update the games list to reflect the change immediately, without requiring a manual page reload.
- **FR-004**: An invalid edit (e.g., a blank required field) MUST show a clear inline error without discarding the admin's other entered values.
- **FR-005**: Each game's PIN status (active/revoked) MUST be visible directly on the games list without requiring the admin to open the edit view.
- **FR-006**: Regenerating a game's PIN MUST always issue a new valid PIN and MUST NOT leave the game without a valid access code at any point.
- **FR-007**: Revoking a game's PIN without reissuing a new one MUST require an explicit confirmation describing the consequence (loss of crew access) before it takes effect, and MUST be visually secondary to the regenerate action.
- **FR-008**: Admins MUST be able to manually create a new game by specifying team, opponent, date, and home/away status.
- **FR-009**: The system MUST prevent creating a game that duplicates an existing game with the same team, date, and opponent, regardless of whether the original was created manually or by automatic sync.
- **FR-010**: Every admin page MUST show a logout action, visually distinct from the section navigation links.
- **FR-011**: Logging out MUST end the admin session and return the admin to the login page.
- **FR-012**: The public site MUST show an admin entry point only to visitors with a currently valid admin session, and MUST NOT show it otherwise.
- **FR-013**: Pending historical athlete matches from bulk import MUST be sorted into a "looks fine" group and a "needs review" group based on the confidence with which their details (including grade) can be determined.
- **FR-014**: A pending athlete's grade MUST only be shown as auto-filled in the "looks fine" group when it can be reliably inferred from that same person's current roster record; otherwise it MUST be routed to "needs review" for manual entry rather than defaulted to any assumed value.
- **FR-015**: Approving the entire "looks fine" group MUST require one explicit confirmation before any records are created.
- **FR-016**: A bulk approval that partially fails MUST report the outcome of each individual row rather than failing or succeeding silently as one unit.
- **FR-017**: Save actions (game edit, new game creation, bulk approval) MUST show a clear in-progress state while a request is pending.
- **FR-018**: Every mutation performed through this feature (game edit, PIN regenerate, PIN revoke, new game creation, and each bulk athlete approval) MUST write an audit entry recording the acting admin, the action taken, the affected record, and a timestamp, per project constitution rule ARCH-002.

### Key Entities *(include if feature involves data)*

- **Game**: A scheduled or completed contest for a team; gains editable opponent/date/home-away fields and a visible PIN status on the admin games list.
- **Game PIN**: The access code that gates stats-crew entry for a specific game; has an active/revoked status and two distinct admin actions (regenerate, revoke).
- **Pending Historical Match**: An unresolved bulk-import record awaiting reconciliation against existing athletes; gains a confidence-based grouping ("looks fine" vs. "needs review") and, where confidently inferable, an auto-filled grade.
- **Admin Session**: The logged-in state that gates access to admin pages and determines whether the public site shows an admin entry point.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An admin can correct a game's details without navigating away from the games list.
- **SC-002**: Zero games are ever left without a valid access PIN as the result of a single, unconfirmed admin action.
- **SC-003**: A manually created game never silently duplicates a game already created by automatic sync, or vice versa.
- **SC-004**: 100% of admin pages provide a visible, reachable way to log out.
- **SC-005**: No visitor without a valid admin session is ever shown an admin entry point on the public site.
- **SC-006**: No pending historical athlete is ever bulk-approved with a grade that was silently guessed rather than reliably inferred or manually confirmed.
- **SC-007**: The share of pending historical athletes requiring fully manual, one-by-one grade entry decreases for athletes who already have a current roster record on another team/sport.
- **SC-008**: 100% of mutations made through this feature (game edits, PIN actions, new game creation, bulk approvals) have a corresponding audit entry.

## Assumptions

- Only one admin role/permission level exists; this feature does not introduce granular per-admin permissions.
- The existing PIN issuance and admin session mechanisms are reused as-is; this feature changes how they are surfaced and confirmed in the UI, not how they work underneath.
- The exact similarity threshold used to detect a "likely typo of an existing roster entry" for the needs-review grouping, and the precise partial-failure reporting mechanism for bulk approval, are implementation details to be finalized during planning rather than fixed by this specification.
- Diamond, volleyball, and tennis stat-entry form designs, referenced in the same roadmap step, are tracked as a separate, not-yet-designed effort and are out of scope for this specification.
- "Add All" has no maximum batch size — the entire "looks fine" group is committed in one action regardless of its size; the per-row partial-failure reporting (see Edge Cases) must therefore scale to however large a single historical-backfill import's "looks fine" group turns out to be.
