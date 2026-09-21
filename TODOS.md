# TODOs

Deferred items from `/office-hours` and `/plan-ceo-review` (2026-09-07), CEO
plan: `~/.gstack/projects/hpapajani-Varsity_Sports_App/ceo-plans/2026-09-07-varsity-sports-hub.md`.

Additional items from `/plan-ceo-review` (2026-09-09) on the Full-Season Data
Rollout feature (spec 002), CEO plan:
`~/.gstack/projects/hpapajani-Varsity_Sports_App/ceo-plans/2026-09-09-full-season-data-rollout.md`.

v3 roadmap (2026-09-19), CEO plan: `docs/v3/v3-ceo-review.md`.

## Fixed — stray test data on boys soccer's public team page (v3 Step 1, 2026-09-19)

**What:** A leftover "Test Season" (2020-01-01 to 2099-12-31) with one
boys-soccer Team row, one "Test Opponent" game, and two `contribution_record`
audit rows was sitting in the shared dev database and rendering as its own
"Boys Soccer" entry (`getAllTeams()`, `lib/db/public-reads.ts:64-85`, has
no filtering for "current" season and sorts by `season.startDate` ascending
— 2020 sorted first). Deleted all 4 rows directly; verified no other sport
or team had similar contamination (checked for any `season.label` matching
"Test" and any `athlete.firstName` matching "Test" — this was isolated).
**Why:** Surfaced while investigating v3 backlog item 4.8 ("boys soccer
needs backfilling") — the real 2025-26 season data was already correctly
backfilled (20 games, verified via `scripts/backfill-maxpreps.ts`); the
premise was wrong, the actual bug was this stray row.
**Context:** Root cause is very likely a test run writing to the real dev
DB instead of an isolated one — this project has no separate test
database (see the shared dev/test DB note elsewhere in this file/memory).
Not fixing that underlying risk here — just the resulting contamination.
**Depends on:** Nothing — done.

## Removed — image share feature (v3 Step 1, 2026-09-19)

**What:** Deleted `lib/share-card/`, `share-card-button.tsx`,
`share-image/route.ts`, and `tests/unit/share-card.test.ts` — the box
score's "share as image" download feature. Removed the `<ShareCardButton>`
usage from `app/(public)/box-score/[gameId]/page.tsx`.
**Why:** Founder direction (v3 backlog item 4.6) — not used, cut for
simplicity rather than maintained unused.
**Salvageable if revisited:** the removed code generated a shareable PNG
box-score card server-side (`share-image/route.ts`) — if a "share this
result" feature is wanted again later, that's the pattern to look at in
git history (commit predates 2026-09-19) rather than rebuilding from
scratch.
**Depends on:** Nothing — done.

## P1 — Belmont/parent buy-in conversation

**What:** Talk to the Belmont High School athletic director/administration
about using the school's name/colors and publishing athlete stats/names
publicly before shipping further.
**Why:** Publishing minors' names and performance data under a real school's
name/branding, without stated buy-in, risks a takedown or trademark
objection that ends the project regardless of code quality — the single
highest-leverage, cheapest risk to retire.
**Pros:** Removes an existential legal/reputational risk for the cost of one
conversation. Likely also unlocks real distribution (coach/AD endorsement)
if they're supportive.
**Cons:** None to investigating — cost is just time and the (low) risk of
hearing "no" before validating anything else.
**Context:** Surfaced by an independent outside-voice review during
`/plan-ceo-review`; wasn't addressed anywhere in the 11-section technical
review because it's not a technical risk.
**Effort:** S (human: ~1 conversation / CC: N/A — not a coding task).
**Priority:** P1
**Depends on:** Nothing — can happen in parallel with build.

## P2 — Volunteer stats-crew staffing risk

**What:** Monitor and plan for crew turnover (seniors graduating),
schedule conflicts (one crew covering overlapping games across sports), and
no-shows.
**Why:** The entire product depends on volunteer students showing up to
track games, indefinitely, with no pay and no coach backing — this is the
real bottleneck, not the software.
**Pros:** Naming it now means it gets watched instead of silently assumed
away.
**Cons:** Not a software fix — requires ongoing recruiting/scheduling effort
from the founder as operator.
**Context:** Flagged by outside-voice review as untouched by the technical
review. Decision: monitor operationally, not solve with software, for now.
**Effort:** N/A (ongoing operational effort, not a build task).
**Priority:** P2
**Depends on:** Nothing.

## P2 — Live in-game box score updates

**What:** Real-time, in-game box score updates instead of post-game-only.
**Why:** The "10x" version of the hub — turns it into a mini live-tracker
fans check during games, not just after.
**Pros:** Could be the differentiator that makes the product feel
indispensable rather than merely useful.
**Cons:** Requires real-time infrastructure and reliable mid-game
connectivity from volunteer students — a real operational risk before the
basic post-game version is even proven.
**Context:** Deferred in `/plan-ceo-review` Step 0D (SELECTIVE EXPANSION
cherry-pick).
**Effort:** L (human: ~1-2 weeks / CC: ~1-2 days).
**Priority:** P2
**Depends on:** Page-view/visitor tracking (below), to evaluate the gate.
**Gate:** Revisit once 30+ unique non-crew viewers visit the box score
within 24h of every game, sustained across 3 consecutive weeks.

## P2 — Basic page-view/visitor tracking

**What:** Lightweight analytics distinguishing crew visits from fan visits
to box score pages.
**Why:** Required before the live-update gate above can actually be
evaluated — without it, the gate metric can never be measured.
**Pros:** Also useful for validating overall demand (the biggest open risk
from the original `/office-hours` diagnostic).
**Cons:** Small added scope; needs a way to distinguish crew from fans
(e.g. crew visits via the token-gated entry link vs. public page visits).
**Context:** Surfaced during Section 2/CEO-plan review as a dependency of
the live-update gate.
**Effort:** S (human: ~1 day / CC: ~1-2 hrs).
**Priority:** P2
**Depends on:** Nothing — can build alongside v1.

## P3 — Fork upgrade-propagation strategy

**What:** Design how bugfixes/schema changes sync across per-school forks
(shared upstream template + per-school diff, or a sync script).
**Why:** Needed once a second school actually forks the repo — Approach C's
fork-per-school model has no shared-tenant code path, so updates don't
propagate automatically.
**Pros:** Avoids locking in a bad answer under time pressure at the first
real fork event.
**Cons:** Designing this before a second school exists risks over-investing
in a speculative scenario — outside voice raised this as a tension; decision
was to keep it deferred.
**Context:** Explicitly deferred (not overturned) after outside-voice
Cross-Model Tension 3 — the counterargument (design it before forking) was
considered and rejected in favor of avoiding premature multi-school
investment.
**Effort:** M (human: ~3-5 days / CC: ~half day) — whenever triggered.
**Priority:** P3
**Depends on:** A real second school actually forking the repo.

## P3 — Live in-app data entry (replacing paper)

**What:** Let the stats crew enter stats live, in-app, during the game
instead of tracking on paper and transcribing afterward.
**Why:** Raised during /plan-eng-review as a possible evolution of the entry
mechanism. Distinct from the existing "live in-game box score updates" TODO
below, which is about fan-facing real-time viewing — this one is about how
the CREW captures data, not how fans see it.
**Pros:** Could reduce transcription lag/errors; feels more "real" in the
moment for the crew.
**Cons:** Reopens the offline-tolerance/connectivity problem that was
explicitly avoided by going paper-first (spotty stadium wifi/cell service).
Real added scope — not attempted until paper-first is proven to work at all.
**Context:** v1 explicitly stays paper-first (decided in /plan-eng-review
after this idea was raised) — this is a possible v2+ direction, not a
near-term plan.
**Effort:** L (human: ~1-2 weeks / CC: ~1-2 days) — whenever triggered.
**Priority:** P3
**Depends on:** Paper-first v1 proving the crew mechanism works at all.

## P3 — Animated transitions (Framer Motion)

**What:** Adopt `motion/react` (Framer Motion) for the hero slideshow
crossfade, page transitions, and hover/interaction polish, matching the AI
Studio prototype's animation feel.
**Why:** Deferred during the `docs/v1/v1-design.md` visual-design pass — v1 ships
the hero slideshow with a plain CSS `transition-opacity` crossfade instead,
keeping the dependency surface minimal while the product is still
validating demand.
**Pros:** Meaningfully more polished feel on the hero slideshow and
interactive elements; matches the prototype's fuller vision.
**Cons:** New dependency + animation code for a v1 that doesn't need it
functionally; real but low urgency compared to shipping the visual design
itself.
**Context:** Decided during the `docs/v1/v1-design.md` restyle session
(2026-09-07) — the design system explicitly documents this as deferred
rather than silently dropped.
**Effort:** S (human: ~1 day / CC: ~1-2 hrs) — swap `HeroSlideshow`'s CSS
crossfade for `motion/react`'s `AnimatePresence`, add entrance transitions
to card sections.
**Priority:** P3
**Depends on:** Nothing — can be picked up any time after v1 ships.

## P3 — Reconciliation queue for unmatched backfilled historical results

**What:** An admin view listing MaxPreps/MileSplit historical results whose
athlete name didn't match any roster entry, so they can be manually matched
later instead of sitting silently unattributed.
**Why:** Spec 002's Edge Cases already accept that an unmatched backfilled
result should still save — this makes that accepted gap visible and
actionable instead of invisible.
**Pros:** Turns an accepted-but-silent gap into a tracked one; would reuse
the same admin list-view pattern as the roster-completion dashboard (spec
002 FR-023).
**Cons:** Only useful once winter/spring rosters exist too, since track
spans both winter and spring — some value is delayed until those rosters
are entered.
**Context:** Deferred during `/plan-ceo-review`'s cherry-pick ceremony
(2026-09-09) rather than built into spec 002's initial scope.
**Effort:** S-M (human: ~1 day / CC: ~2 hrs).
**Priority:** P3
**Depends on:** The MaxPreps/MileSplit historical backfill (spec 002 FR-012,
FR-013) actually running once, so unmatched-result volume is known.
**Gate:** Revisit once a real backfill run's unmatched-result count is
known.

## P3 — Athlete de-duplication for bulk CSV-imported rosters

**What:** Apply the same exact-match search/reuse logic that one-at-a-time
roster entry uses (spec 002 FR-022) to bulk CSV/paste imports too, instead
of every bulk-imported row always creating a new Athlete record.
**Why:** Bulk import was deliberately scoped to skip search/reuse (a
human-confirmation step incompatible with unattended batch import) — this
tracks the accepted gap that leaves open.
**Pros:** Would close the one case where item 3's duplicate-athlete
protection doesn't apply.
**Cons:** Requires designing a non-interactive resolution for ambiguous or
uncertain matches during a batch operation — genuinely harder than the
one-at-a-time case, which has a human present to confirm.
**Context:** Deferred during `/plan-ceo-review`'s cherry-pick ceremony
(2026-09-09).
**Effort:** M (human: ~2-3 days / CC: ~half day).
**Priority:** P3
**Depends on:** Bulk CSV import (spec 002 FR-021) shipping first.
**Gate:** Revisit if a real bulk import run produces 2+ likely-duplicate
name+grade pairs against existing Athlete records.

## P3 — Fuzzy opponent-name matching for historical-backfill duplicate detection

**What:** Improve the historical backfill's duplicate-game check (spec 002
FR-026, currently exact match on team+date+opponent name) to tolerate
opponent-name spelling drift between sources (e.g. "St. Mary's" vs. "Saint
Mary's").
**Why:** FR-026's exact match is a known, accepted risk — closes it if it
turns out to matter in practice.
**Pros:** Removes a named, real risk entirely.
**Cons:** Fuzzy matching has its own false-positive risk (merging two
genuinely different games); adds real complexity for a risk that may never
materialize.
**Context:** Surfaced by an outside-voice review during `/plan-ceo-review`
(2026-09-09); deliberately not built ahead of evidence it's needed.
**Effort:** M (human: ~2-3 days / CC: ~half day).
**Priority:** P3
**Depends on:** The historical backfill (spec 002 FR-012/FR-013) running at
least once.
**Gate:** Revisit only if the first real backfill run actually produces a
duplicate traceable to opponent-name spelling drift.

## P3 — Roster-entry progress feedback and team-switch shortcut

**What:** On `/admin/rosters`, show a running per-team count as athletes
are added ("14 added to Girls Soccer") and a one-click "Next team"
action once a team has at least one entry, so an administrator can chain
through all six fall teams' roster entry without returning to a team
picker each time.
**Why:** SC-005 explicitly frames fall-roster entry as a single-sitting
task covering ~100+ athletes across six teams, but the plan as specified
gives zero feedback on where the administrator is in that session.
**Pros:** Turns a monotonous, repetitive entry task into a visible-
progress checklist; directly serves SC-005's "single sitting" framing.
**Cons:** Not blocking — the speed requirements (SC-005, well under a
minute per athlete; SC-008, bulk paste under a minute total) may already
be sufficient on their own without added journey design.
**Context:** Surfaced during `/plan-design-review` Pass 3 (User Journey
& Emotional Arc, 2026-09-10) and explicitly declined for spec 002's
initial scope — see `docs/v2/v2-design.md`'s "Deferred" section.
**Effort:** S (human: ~1-2 hrs / CC: ~20 min).
**Priority:** P3
**Depends on:** `/admin/rosters` (spec 002 FR-007, FR-021) shipping
first.
**Gate:** Revisit if real usage during the fall-roster entry session
shows fatigue or drop-off partway through the six teams.

## P3 — Athlete rollup edge cases

**What:** Handle mid-season transfers and stat attribution for
forfeited/postponed games in athlete season rollups.
**Why:** Both are real but lower-frequency events than the core rollup
feature; not needed for v1 to be useful.
**Pros:** More accurate rollups for edge-case athletes/games.
**Cons:** Adds complexity to the rollup query logic for infrequent cases.
**Context:** Multi-sport athletes are already handled structurally (one
athlete entity across teams) — these are the remaining, narrower edge cases.
**Effort:** S-M (human: ~1-2 days / CC: ~2-3 hrs).
**Priority:** P3
**Depends on:** Core athlete rollup feature (v1 scope) shipping first.

## P2 — Boys ice hockey: HomeTeamsONLINE box-score scraping (new feature, spec TBD)

**What:** A 4th external stat source — `belmonthighschoolhockey.com`
(HomeTeamsONLINE platform) — for boys ice hockey, scraping real per-game
box scores (goals/assists per player per game) from its schedule/box-
score pages, following the same `ExternalStatSource`-style pattern spec
002 established for SwimCloud/MileSplit. Would replace crew PIN entry
for boys hockey specifically, the same way spec 002 replaced it for
swim/dive and cross country/track.
**Why:** Founder-provided URL (2026-09-10) confirms this site has richer
data than expected: not just season-aggregate stats (goals/assists/
points totals, no per-game breakdown) but a real per-game schedule with
final scores, and most games link to detailed box-score/play-by-play
pages — a genuine match for the app's existing per-game stat model.
**Pros:** Removes another sport from the volunteer-crew bottleneck
(P2 item above); reuses spec 002's already-built `ExternalStatSource`
interface and stat-sync pipeline pattern almost directly.
**Cons:** A brand-new external source/platform (HomeTeamsONLINE, not
MaxPreps/MileSplit/SwimCloud) — real markup structure for the box-score/
play-by-play pages specifically hasn't been inspected yet, only the
season-stats and schedule pages. Girls ice hockey has no equivalent on
this site (checked 2026-09-10) — boys-only unless a separate site is
found for girls.
**Context:** Explicitly scoped OUT of spec 002 (Full-Season Data
Rollout) per founder direction 2026-09-10, to keep that feature's
already-large scope (91 tasks, 4 review gates) stable — this should be
its own `/speckit-specify` pass once 002 ships or reaches a clean
checkpoint.
**Effort:** Unestimated — needs its own spec/plan pass to size (a new
scraper adapter + real markup inspection of the box-score pages).
**Priority:** P2
**Depends on:** Spec 002 (Full-Season Data Rollout) shipping first, per
founder direction — avoid a second in-flight scraper-pipeline effort
while 002's SwimCloud/MileSplit pipeline is still mid-implementation.

## P2 — User-friendly message when the database is unreachable

**What:** If the Postgres database can't be reached, show a clear
failure message rather than a generic/raw error — e.g. "We're having
trouble loading this right now (try checking your wifi)" or similar
phrasing, surfaced wherever a page/route actually hits this case.
**Why:** Founder-requested (2026-09-10). `lib/errors/index.ts` already
defines a `ConnectionError` class with a similar friendly message
("We're having trouble loading this right now — please try again
shortly") but it is never actually thrown anywhere in the codebase —
nothing currently catches a real DB connection failure (e.g. `postgres`
client connection refused/timeout) and converts it to this error, so a
genuine outage would currently surface a raw/unhandled error instead.
**Pros:** Closes a real gap between an error class that already exists
and the actual failure path that should trigger it; a clearer message
than a generic error, especially for a non-technical admin at game time.
**Cons:** Needs care about where to catch this (DB client init vs. every
individual query) without swallowing other, unrelated errors.
**Context:** Requested while working through 002's Human Review Gate 3
approval; scoped as a follow-up rather than done inline mid-gate-review.
**Effort:** S (human: ~30 min / CC: ~30-45 min) — wire real detection of
a DB-connection-class error (not just any thrown error) into
`toErrorResponse` (`lib/errors/index.ts`) and/or `lib/db/client.ts`, and
decide the exact wording (the "try checking your wifi" framing is a
suggestion, not final copy).
**Priority:** P2
**Depends on:** Nothing — can be picked up any time.

## P1 — SwimCloud is Cloudflare-blocked: swim & dive has no working data path

**What:** Unblock `lib/scraper/swimcloud-source.ts` (still a stub) and
`scripts/backfill-swimcloud.ts` (never built, spec 002 User Story 9),
both of which need real access to SwimCloud's pages.
**Why:** Confirmed 2026-09-11 (Phase 11): SwimCloud's real pages sit
behind Cloudflare's active bot-management JS challenge — every request,
including one with realistic browser headers, returns 403 with
`Cf-Mitigated: challenge`. This app's entire scraper architecture is a
server-side `fetch()` call (required to run on Vercel's serverless
functions); a JS challenge categorically cannot be passed that way,
unlike MaxPreps and MileSplit, both plain-HTTP-accessible once the
right URL/API was found. The practical consequence is real, not
theoretical: FR-031 already removes the manual crew-entry fallback for
swim & dive (by design, since the sync was expected to work), so with
the sync also blocked, swim & dive games (fall girls, winter boys) have
**no way to get stats onto the site at all** right now.
**Pros:** Any of the 3 options below fully restores swim & dive's
intended data path (matching the other 3 auto-synced sports, which all
work).
**Cons:** Every option adds real cost/complexity beyond this app's
current architecture:

- A headless browser (e.g. Playwright) for the one-time historical
  backfill only, run manually/locally rather than on Vercel — cheapest,
  but only solves User Story 9 (the backfill), not the ongoing weekly
  sync, which would still need to run automatically on Vercel and hit
  the same wall.
- A paid anti-bot-bypass service (e.g. ScrapingBee, ScraperAPI) —
  solves both the backfill and the ongoing sync from Vercel, but adds
  real recurring cost and a new external vendor dependency.
- Keep accepting the gap — zero cost, but swim & dive stays
  functionally broken indefinitely.
  **Context:** Founder decision 2026-09-11, mid-Phase-11: accept the gap
  for now rather than add new infrastructure/cost to unblock it
  immediately. See `specs/002-full-season-data-rollout/spec.md`'s "Session
  2026-09-11 (Phase 11 blocker)" Clarification and `tasks.md`'s Phase 11 /
  Gate 4 notes for the full technical writeup.
  **Effort:** Unestimated for the paid-service route (needs vendor
  research + a small adapter rewrite); S-M (human: ~half day / CC: ~2-3
  hrs) for the manual-Playwright-backfill-only route, which doesn't touch
  the ongoing sync's architecture at all.
  **Priority:** P1 (an entire sport, both its seasonal teams, currently
  has no way to receive stats — not a cosmetic gap)
  **Depends on:** A founder decision on which of the 3 options above to
  take; nothing technical blocks starting once that's chosen.
