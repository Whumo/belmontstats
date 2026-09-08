# TODOs

Deferred items from `/office-hours` and `/plan-ceo-review` (2026-09-07), CEO
plan: `~/.gstack/projects/hpapajani-Varsity_Sports_App/ceo-plans/2026-09-07-varsity-sports-hub.md`.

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
**Why:** Deferred during the `docs/design.md` visual-design pass — v1 ships
the hero slideshow with a plain CSS `transition-opacity` crossfade instead,
keeping the dependency surface minimal while the product is still
validating demand.
**Pros:** Meaningfully more polished feel on the hero slideshow and
interactive elements; matches the prototype's fuller vision.
**Cons:** New dependency + animation code for a v1 that doesn't need it
functionally; real but low urgency compared to shipping the visual design
itself.
**Context:** Decided during the `docs/design.md` restyle session
(2026-09-07) — the design system explicitly documents this as deferred
rather than silently dropped.
**Effort:** S (human: ~1 day / CC: ~1-2 hrs) — swap `HeroSlideshow`'s CSS
crossfade for `motion/react`'s `AnimatePresence`, add entrance transitions
to card sections.
**Priority:** P3
**Depends on:** Nothing — can be picked up any time after v1 ships.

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
