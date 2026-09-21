# Feature Specification: Varsity Sports Hub (v1)

**Feature Branch**: `main`

**Created**: 2026-09-07

**Status**: Draft

**Input**: User description: "Read the documents in the docs folder." — derived from `docs/v1/v1-office-hours-diagnostic.md` (`/office-hours`), `docs/v1/v1-ceo-review.md` (`/plan-ceo-review`), and `docs/v1/v1-eng-review.md` (`/plan-eng-review`), which together define the fully-scoped v1 product and architecture decisions for the Belmont Varsity Sports Hub.

## Clarifications

### Session 2026-09-07

- Q: How do athlete and roster records get created in the first place — sourced automatically from the same external system as schedules, entered by an administrator, or typed in by the stats crew as they transcribe each game? → A: Rosters are manually entered by an administrator at the start of each season for each sport.
- Q: If two different stats-crew members try to submit or edit the same game's box score at the same time, what should happen? → A: The most recent submission is saved (last write wins); the existing contributor/timestamp audit trail makes the overwrite visible afterward.

### Session 2026-09-07 (mid-implementation amendment)

- Q: Access codes were lengthened from 4 to 6 digits during implementation. Given that, should repeated wrong access-code attempts still be actively blocked (original FR-007), or is the larger code space (1,000,000 possibilities) sufficient on its own? → A: No active blocking. The 6-digit code space is the sole defense against guessing; FR-007 is removed rather than left unmet by the implementation.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Stats crew submits a box score after a game (Priority: P1)

A student volunteer on the stats crew tracks a game on a paper stat sheet at
the venue, then later — from home, school, or anywhere with normal internet
access — opens a link for that specific game, enters its access code, and
transcribes the paper stats into a form matching that sport's statistics.
They also enter their name or initials. If they made a mistake, they can
return to the same link later and correct the submission.

**Why this priority**: This is the foundational, highest-risk flow. Nothing
else in the product has any value without real stats getting from paper into
the system, and the entire distribution strategy depends on volunteer
students being willing and able to do this repeatedly, all season.

**Independent Test**: Can be fully tested by transcribing one real (or
sample) game's paper stats through the entry form and confirming the data is
saved correctly, without any other feature (public viewing, search, etc.)
needing to exist yet.

**Acceptance Scenarios**:

1. **Given** a game with a valid access code and no stats submitted yet,
   **When** the crew member enters the code and submits a complete
   transcription, **Then** the box score is saved and the game's status
   changes to "stats recorded."
2. **Given** a game that already has a submitted box score, **When** a crew
   member uses the same access code to correct a mistake, **Then** the
   correction is saved and the game's status reflects that it was corrected.
3. **Given** an entry form with zero statistics filled in, **When** the crew
   member tries to submit, **Then** the system blocks the submission and
   explains that at least one statistic is required.
4. **Given** a crew member accidentally double-clicks submit, **When** the
   request is processed, **Then** only one box score record exists for that
   submission — no duplicates.

---

### User Story 2 - Fan browses schedules and box scores (Priority: P1)

A parent, student, or fan visits the site to check when their team plays
next, or to see how a recent game went. They browse from the homepage to a
specific team's schedule, then to a specific game's box score, without
needing to sign in.

**Why this priority**: This is the core "hub" value proposition — replacing
scattered, often-missing box scores with one reliable public source. It is
equally foundational to User Story 1, since it is the reason the data
entry flow (Story 1) exists at all.

**Independent Test**: Can be fully tested by publishing a schedule and at
least one box score (seeded directly, without the entry form needing to be
built yet) and confirming a visitor can find and read them.

**Acceptance Scenarios**:

1. **Given** a team has games scheduled for the season, **When** a fan
   visits that team's page, **Then** they see the full schedule, sourced
   automatically without anyone having manually entered it.
2. **Given** a game has been played and stats submitted, **When** a fan
   opens that game's box score, **Then** they see the full statistical
   record for both teams.
3. **Given** a game has been played but stats have not yet been submitted,
   **When** a fan opens that game's page, **Then** they see a clear
   indication that stats are pending — not a page that looks identical to a
   game that hasn't happened yet, and not a blank/broken page.
4. **Given** a team has no games scheduled yet (start of season), **When** a
   fan visits that team's schedule page, **Then** they see a clear "no
   games scheduled yet" message rather than an empty table.
5. **Given** a brief database connectivity interruption, **When** a fan
   requests a page that was already generated, **Then** the page still
   loads successfully.

---

### User Story 3 - Athlete's season stat record for recruiting (Priority: P2)

An athlete on a sport that doesn't get much outside coverage wants a single
page showing their statistics across the whole season (and across every
sport they play, if more than one) that they can point a college coach to,
or simply feel proud of.

**Why this priority**: This is the single sharpest, most validated user need
identified in the underlying research — a real, high-stakes consequence
(college recruiting) for a specifically-named persona, not a hypothetical
"nice to have."

**Independent Test**: Can be fully tested once at least one athlete has
multiple recorded games (and, ideally, participation across two sports) by
confirming their profile page correctly aggregates all of their statistics.

**Acceptance Scenarios**:

1. **Given** an athlete has recorded stats in several games this season,
   **When** someone views that athlete's profile, **Then** they see the
   athlete's statistics aggregated across all those games.
2. **Given** an athlete plays more than one sport, **When** someone views
   their profile, **Then** statistics from every sport they play appear on
   the same profile, correctly attributed to each sport.
3. **Given** an athlete has only had stats recorded for some of their games
   so far this season, **When** someone views their profile, **Then** the
   page explicitly states how many games have been recorded out of how many
   have been played, rather than presenting a partial total as if it were
   complete.

---

### User Story 4 - Ask a natural-language question about the site's data (Priority: P2)

A visitor wants to ask something like "how many goals did Jane Doe score
this season?" or "when do we play our next home game?" instead of
navigating through pages to find it, and get a direct answer they can
verify.

**Why this priority**: Adds a materially better way to reach the same public
information already in the hub, differentiating it from a plain list of
pages — the founder specifically prioritized this into v1.

**Independent Test**: Can be tested once any public data exists, by asking a
question about that data and confirming the answer is accurate and links
back to the real record.

**Acceptance Scenarios**:

1. **Given** public data exists about a game, team, or athlete, **When** a
   visitor asks a relevant natural-language question, **Then** they receive
   an answer grounded in that data, along with a link to the actual
   page it came from.
2. **Given** a question about data that doesn't exist (e.g., a sport not
   covered by the hub, or a nonexistent athlete), **When** a visitor asks,
   **Then** the system says it doesn't have that information rather than
   inventing an answer.
3. **Given** many rapid searches from the same visitor in a short time,
   **When** they exceed a reasonable usage rate, **Then** further searches
   are temporarily limited rather than the feature failing or the site
   incurring unbounded cost.

---

### User Story 5 - Share a box score (Priority: P3)

A parent or athlete wants to share a completed game's result on social media
or in a group chat.

**Why this priority**: A cheap distribution/growth mechanism, not core
functionality — the hub delivers its primary value without it.

**Independent Test**: Can be tested once a box score with stats exists, by
generating and viewing the shareable image.

**Acceptance Scenarios**:

1. **Given** a game has a submitted box score, **When** someone requests to
   share it, **Then** a shareable image summarizing the result is generated.
2. **Given** the shareable image cannot be generated for some reason,
   **When** someone views that box score, **Then** the share option is
   simply not shown — the rest of the page is unaffected.

---

### User Story 6 - Founder manages games and access as administrator (Priority: P3)

The founder, as the site's sole operator, needs to see which games are
still missing stats so they can follow up with the crew, and needs to be
able to shut off a specific game's access code if it's ever misused.

**Why this priority**: Necessary operational tooling for running the site at
all, but not something an end user (fan, athlete, crew member) directly
experiences.

**Independent Test**: Can be tested once games exist with varying statuses,
by confirming the admin view correctly lists them and that revoking a code
takes effect immediately.

**Acceptance Scenarios**:

1. **Given** games in different states (not yet played, stats pending,
   stats recorded), **When** the founder views the admin games list,
   **Then** games are clearly grouped or filterable by status.
2. **Given** a game's access code needs to be shut off, **When** the founder
   revokes it, **Then** any further attempt to submit or edit that game's
   box score using the old code is rejected.
3. **Given** automatic schedule/result sourcing fails (e.g., the external
   source changes format), **When** this happens, **Then** the founder is
   alerted rather than the schedule silently going stale.

---

### Edge Cases

- What happens when a game's date, time, or opponent changes on the external
  schedule source after it's already been synced into the hub?
- What happens when a fan requests a box score for a game that has been
  played, but the external source hasn't posted a result and the crew
  hasn't submitted stats either? (The page must say so explicitly, not show
  a blank or broken page.)
- What happens when a crew member enters a statistic value that doesn't make
  sense for that sport (e.g., a negative time or an impossible count)?
- What happens when someone repeatedly enters the wrong access code for a
  game? (Nothing actively blocks further attempts — the 6-digit code space
  is the only defense, per the 2026-09-07 amendment above.)
- What happens when an access code is revoked while a crew member has the
  entry form open and unsubmitted? (Their next submission attempt must be
  rejected with a clear explanation, not a confusing error.)
- What happens when a multi-sport athlete's profile is viewed but one of
  their teams' seasons hasn't started yet?
- What happens when the external schedule source is temporarily unreachable
  during a sync attempt?
- What happens when two different stats-crew members submit or edit the same
  game's box score at nearly the same time? (The most recent submission is
  saved; the contribution record makes the overwrite visible afterward.)

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST allow public visitors to view team schedules
  without requiring an account or sign-in.
- **FR-002**: System MUST allow public visitors to view box scores for
  played games, including a clear, distinct indicator when a game has been
  played but stats have not yet been recorded.
- **FR-003**: System MUST allow public visitors to view an athlete's season
  statistics, aggregated across every sport and team the athlete
  participates in.
- **FR-004**: System MUST display an athlete's season statistics alongside
  an explicit count of games recorded versus games played, so a partial
  record is never presented as a complete one.
- **FR-005**: System MUST restrict box-score submission and editing to
  holders of a valid, game-specific access code.
- **FR-006**: System MUST allow the same access code to be used both for a
  game's initial stats submission and for later corrections.
- **FR-007**: System's access codes MUST be long enough (6 digits,
  1,000,000 possibilities) that guessing is impractical without active
  attempt-blocking. _(Amended 2026-09-07 — originally required temporarily
  blocking further attempts after repeated incorrect entries; superseded
  by the code-length change per the Clarifications entry above.)_
- **FR-008**: System MUST allow an administrator to revoke and reissue a
  game's access code at any time.
- **FR-009**: System MUST record the self-identified name or initials of
  whoever submits or edits a box score, along with a timestamp, for an
  auditable history of changes.
- **FR-010**: System MUST reject a box-score submission that contains no
  recorded statistics, rather than saving it as a blank record.
- **FR-011**: System MUST ensure that resubmitting the same box score
  (e.g., due to a double-click or a retried network request) never creates
  duplicate records.
- **FR-012**: System MUST preserve a crew member's entered data if a
  submission attempt fails, so they do not have to re-enter it from paper.
- **FR-013**: System MUST source team schedules, and game results where
  available, automatically from an external sports-data source rather than
  requiring manual entry of every game.
- **FR-014**: System MUST clearly indicate on a game's page when the
  external source has not yet posted a result for a played game.
- **FR-015**: System MUST alert an administrator when automatic
  schedule/result sourcing fails, rather than silently continuing to show
  stale data.
- **FR-016**: System MUST support recording statistics specific to each
  sport's actual categories (e.g., track and field events are recorded
  distinctly from team-ball-sport statistics).
- **FR-017**: System MUST distinguish teams by sport, gender, and season
  (e.g., boys' and girls' teams in the same sport are separate teams).
- **FR-018**: System MUST be able to generate, on demand, a shareable
  summary image for any box score that has recorded stats.
- **FR-019**: System MUST hide the sharing option for a box score if the
  shareable image cannot be generated, without otherwise disrupting the
  page.
- **FR-020**: System MUST provide a natural-language search over the site's
  public data, returning answers that are grounded in, and linked back to,
  the actual underlying page.
- **FR-021**: System MUST NOT expose access codes, administrator-only data,
  or contributor identity fields through the search feature — search only
  ever sees the same data a public visitor could already see.
- **FR-022**: System MUST limit how many searches a single visitor can
  perform in a short period, to prevent excessive usage or cost.
- **FR-023**: System MUST remain configurable per school (name, branding,
  list of sports/teams) such that supporting an additional school requires
  only a configuration change, not a rewrite of core logic.
- **FR-024**: System MUST continue to serve already-generated public pages
  during a brief interruption in underlying data-storage connectivity.
- **FR-025**: System MUST keep its underlying data storage active during
  low-traffic periods (e.g., the off-season), so the first visitor after a
  gap does not experience a broken or unusually slow page.
- **FR-026**: System MUST allow an administrator to manually enter and
  maintain each team's roster (its athletes) at the start of each season,
  independent of and prior to any game or box-score data existing for that
  team.
- **FR-027**: System MUST resolve two concurrent submissions to the same
  game's box score by accepting the most recent write, relying on the
  contribution record (FR-009) to make the overwrite visible after the
  fact rather than detecting or blocking the conflict itself.

### Key Entities _(include if feature involves data)_

- **School**: One deployed instance's identity — name, branding, and the
  list of sports/teams it offers. v1 has exactly one (Belmont).
- **Team**: A specific sport + gender + season combination (e.g., "Girls
  Cross Country, Fall 2026"). Boys' and girls' teams in the same sport are
  distinct.
- **Athlete**: One real person, who may belong to multiple teams across
  different sports and seasons; their statistics are aggregated across all
  of them on one profile. Athlete/roster records are entered manually by an
  administrator at the start of each season, per team — not sourced from
  the external schedule system and not created ad hoc during stat entry.
- **Game**: A scheduled or played contest for a team, sourced automatically
  from an external schedule source, with a status (not yet played / stats
  pending / stats recorded / corrected) and its own access code for stat
  entry.
- **Box Score**: The sport-specific statistical record tied to one game,
  containing each participating athlete's performance in that game.
- **Contribution Record**: The self-identified name/initials and timestamp
  attached to each box-score submission or edit, forming an audit trail.
- **Season Rollup**: A derived, aggregated view of an athlete's statistics
  across all their recorded games, used on the athlete's profile page.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A fan can navigate from the homepage to a specific game's box
  score in 3 clicks or fewer.
- **SC-002**: Every played game correctly displays one of three distinct
  states — "stats pending," "stats recorded," or "corrected" — with zero
  games showing an ambiguous or blank state.
- **SC-003**: A stats-crew member can transcribe one game's paper stats into
  a complete box-score submission in under 10 minutes.
- **SC-004**: Zero duplicate box-score records are created across 100 test
  submissions that intentionally include double-clicks and retried
  requests.
- **SC-005**: 100% of athlete season-rollup pages correctly state their
  games-recorded-out-of-games-played count.
- **SC-006**: At least 95% of natural-language search queries about data
  that exists in the hub return an answer with a valid, working source
  link.
- **SC-007**: Previously-generated public pages remain accessible during a
  simulated brief database outage, with zero pages returning a raw
  server-error page to a visitor.
- **SC-008**: A second school's deployment can be stood up using only
  configuration changes, with zero changes to core application logic
  required (validated by a dry-run fork/config exercise).

## Assumptions

- v1 targets a single school (Belmont High School, MA). Multi-school support
  is a config-driven architectural goal for later, not something this
  feature validates with a second real school.
- v1 covers every varsity sport at Belmont **except** football and
  basketball (the two "revenue" sports, which already have outside
  recruiting-grade stat tracking and are linked to their existing pages
  instead), explicitly including track and cross-country.
- Data entry is paper-first: the stats crew records games on paper at the
  venue and transcribes into the system afterward with normal connectivity.
  Live, in-game entry directly from a device is out of scope for v1.
- There is no user-account or login system. Access to stat entry is
  controlled entirely by a per-game access code, not by individual
  identity — the "contributor name/initials" field is self-reported, not
  authenticated.
- Recruiting, scheduling, and retaining the volunteer stats crew is an
  operational responsibility of the founder, not a system feature.
- Real-time, in-game live score updates are explicitly out of scope for v1,
  pending a future demand signal.
- The natural-language search feature depends on a third-party AI service
  and its usage-limit terms being sufficient for this site's traffic; if
  that service becomes unavailable or too costly, search may be degraded or
  disabled without affecting the rest of the hub.
- Formal arrangements with the school's athletic department regarding use of
  the school's name and branding are being pursued separately and are not a
  precondition validated by this specification.
- Reasonable, industry-standard defaults apply where this specification
  doesn't state an exact number (e.g., exact access-code lockout thresholds,
  exact search rate limits) — these are implementation details to be set
  during planning, not user-facing scope decisions.
