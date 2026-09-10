# Phase 0 Research: Full-Season Data Rollout (v2)

## 1. Atomic sync-lock + last-successful-sync tracking (FR-046, FR-038)

**Decision**: A new `sync_status` table (`schema/sync-status.ts`), one row per
source (`"swimcloud"` | `"milesplit"`), with `locked_at` (nullable
timestamp), `last_success_at` (nullable timestamp), `last_attempt_at`
(timestamp). Lock acquisition is a single conditional `UPDATE ... WHERE
source = ? AND locked_at IS NULL RETURNING *` — if it returns zero rows,
the caller (a manual "sync now" trigger racing the weekly cron, or vice
versa) knows another sync is in progress and rejects with FR-030's inline
failure message, instead of proceeding. Release is an unconditional
`UPDATE ... SET locked_at = NULL`. `last_success_at` is updated only on a
successful run and is exactly the value FR-038's "no successful sync in
2+ weeks" banner reads.

**Rationale**: This project already solved an equivalent problem —
`schema/rate-limit-bucket.ts` + `lib/auth/rate-limit.ts` use an atomic
Postgres `INSERT ... ON CONFLICT DO UPDATE` instead of a second service
(Redis) specifically because a single conditional write is atomic under
Vercel's stateless concurrent serverless invocations. A conditional
`UPDATE ... WHERE locked_at IS NULL` has the identical atomicity property
for a lock (one invocation's UPDATE either finds the row unlocked and
claims it, or finds it already locked and affects zero rows — no race
window). Reusing this pattern needs no new dependency and no new
infrastructure, consistent with this project's zero-budget constraint.
One table also happens to satisfy both FR-046 (the lock) and FR-038 (the
alert's data source) — they're the same "sync health" concept, not two
separate mechanisms.

**Alternatives considered**:

- Postgres advisory locks (`pg_advisory_lock`) — rejected: works within a
  single DB session/connection, which doesn't map cleanly onto Vercel's
  per-invocation serverless connections; the row-based conditional UPDATE
  is simpler to reason about and test against a real Postgres instance
  the same way `rate-limit.ts` already is.
- A separate in-memory flag — rejected for the same reason `rate-limit.ts`
  rejected an in-memory counter: does not persist or synchronize across
  stateless serverless invocations, so it would silently fail to prevent
  the actual race FR-046 exists to close.
- Deriving "last successful sync" from log lines (matching
  `alertScraperFailure`'s existing console.error pattern) instead of a DB
  column — rejected: FR-038 requires the admin dashboard to *display* a
  2-week-staleness banner, which means querying a timestamp, not grepping
  Vercel's log stream at render time. The existing log-based pattern
  (`lib/scraper/alert.ts`) stays for granular per-attempt failure detail;
  `sync_status.last_success_at` is the queryable summary the UI reads.

## 2. SwimCloud/MileSplit scraping technique

**Decision**: Same approach as the (not-yet-implemented) MaxPreps adapter
— a plain `fetch(teamSourceUrl)` followed by server-side HTML parsing, no
headless browser, no new dependency. Both new adapters (`lib/scraper/
swimcloud-source.ts`, `lib/scraper/milesplit-source.ts`) implement the new
`ExternalStatSource` interface (FR-035) the same way `maxpreps-source.ts`
implements `ExternalScheduleSource` — a thin adapter around
`fetch` + parsing, fully separable from `sync.ts`'s upsert/attach logic so
that logic stays testable against a fake source (`tests/helpers/`)
without depending on real markup.

**Rationale**: `lib/scraper/maxpreps-source.ts` already documents its own
"KNOWN GAP" — the actual HTML-parsing logic for MaxPreps isn't implemented
yet either, pending Belmont's real team URLs. This feature doesn't need to
resolve a *harder* scraping problem than 001 already accepted; it needs to
apply the same accepted approach to two more sites. Introducing a headless
browser (e.g. Playwright-as-a-scraper, distinct from its existing use as
this project's E2E test runner) would be new infrastructure weight
(slower cold starts, more memory, real cost implications on Vercel
serverless) unjustified unless a concrete site is confirmed to require
JS-rendered content — not yet known, since real URLs haven't been
resolved (see plan.md's "explicitly not resolved" note). If, during
implementation, SwimCloud or MileSplit turns out to require JS execution
to expose data (unlike a plain fetch), that becomes a research-time
discovery for whoever builds that specific adapter — flagged here as a
known risk, not preemptively engineered around.

**Alternatives considered**:

- Headless browser (Playwright/Puppeteer) scraping — rejected preemptively
  per DES-001 YAGNI: no evidence yet that plain `fetch` is insufficient
  for these two sites specifically.
- A third-party scraping API/service — rejected: new recurring cost and a
  new secret to manage, conflicting with the zero-budget constraint, for
  a scale (single school, weekly cadence) that doesn't need it.

## 3. Diving entry-form UI extension (FR-047)

**Decision**: Add `"diving"` as a third value to `event-fields.tsx`'s
`EventFieldsProps["shape"]` union (currently `"trackAndField" |
"swimming"`) and to `entry-form.tsx`'s `EVENT_SHAPES` set. `EventRow`'s
existing per-shape branches (`shape === "trackAndField"` for the
time/distance type toggle, `shape === "swimming" ? "Time (seconds)" :
...` for the value-field label) gain a `diving` case: no time/distance
toggle (diving results are always a judged score, not a type choice), and
the value field's label becomes "Judged Score" instead of "Time
(seconds)". No new field-entry component is created — this is a new
branch on the existing repeating-event-rows component every per-event
shape already shares.

**Rationale**: `event-fields.tsx` was already built as a shared component
parameterized by `shape`, specifically to avoid a fourth near-duplicate
form component for what is structurally the same "repeating event rows"
interaction (event name + a result value + place). Diving's only real
difference from swimming is what the "value" field represents (a judged
score vs. elapsed time) — a label/omit-the-toggle change, not a new
interaction pattern. Building a wholly separate diving entry component
would duplicate `EventFields`'s add/remove-row logic for no interaction
benefit, violating DES-004 (no abstractions for a case an existing
abstraction already covers) and DES-016 (three near-identical components
where one parameterized one already exists).

**Alternatives considered**:

- A new standalone `DivingFields` component — rejected: no interaction
  difference from `EventFields` beyond one field's label and one omitted
  toggle; would duplicate the add/remove-row logic `EventFields` already
  has, violating DRY (DES-016) without a corresponding benefit.
- Reusing `swimming`'s existing "Time (seconds)" label unchanged for
  diving (skip the UI distinction) — rejected: a judged score is not a
  time, and labeling it as one would actively mislead whoever fills out
  the correction form (FR-047), directly contradicting FR-032's own
  rationale for giving diving a distinct shape in the first place ("a
  judged score and a time are not the same kind of result").

## 4. Scraper rate-limiting implementation (FR-048)

**Decision**: A simple `await sleep(1500)` (or similar fixed constant,
1000-2000ms) between sequential requests within each scraper's per-team
or per-meet loop — no token-bucket, no external rate-limiting library.

**Rationale**: Already decided at the policy level in `/speckit-clarify`
(fixed, hardcoded delay, no configuration needed). This project's scrapers
already process teams/meets sequentially, in a `for` loop (see
`syncAllSchedules` in `lib/scraper/sync.ts`) — a fixed delay between
iterations is a one-line addition to an already-sequential loop, not a
new concurrency-control mechanism. A token-bucket or adaptive
rate-limiter would be speculative generality (DES-009) for a fixed,
low-volume, sequential, weekly-cadence workload with no concurrent
callers to arbitrate between.

**Alternatives considered**:

- A shared rate-limiting utility/library — rejected: three call sites (one
  per scraper) sharing one 1-line `sleep` helper doesn't meet DES-016's
  "3+ occurrences" DRY threshold in a way that justifies a new dependency;
  a small shared `lib/scraper/sleep.ts` helper (not a library) is
  sufficient if the same constant is needed in more than one place.

## 5. Real MaxPreps/MileSplit/SwimCloud URL resolution (FR-017, SC-003)

**Decision**: Explicitly deferred to implementation (Slice 3's first
task, per `docs/v2/v2-ceo-review.md` Step 0E Hour 4-5), not resolved as
part of this planning phase.

**Rationale**: 001's own shipped `config/school.config.ts` still has
`maxPrepsTeamUrl: null` for every sport — URL research was never a
planning-artifact deliverable for 001 either, despite spec 001 needing
real URLs just as much as spec 002 does. SC-003 (reworded during
`/speckit-clarify` round 2 to "...resolved before any historical backfill
or ongoing sync can run," matching FR-017's own timing, after the
original "by the end of this feature's planning" wording was found
unmeetable by `/speckit-analyze`) is a Success Criterion the *feature*
must meet before Slice 3 ships, not a criterion this `/speckit-plan`
command must satisfy — planning here produces the architecture and data
model that the URL-resolution task will populate, not the URLs
themselves. Attempting live web research for ~13 sport/gender
combinations across three commercial sites inside a planning session
would also risk exactly the request-pacing/ToS concern FR-048 exists to
manage, for data that becomes stale the moment a site restructures its
URLs — better done once, deliberately, as its own tracked implementation
task (already present in `docs/v2/v2-ceo-review.md`'s task list as
T11/T12).

**Alternatives considered**:

- Resolve real URLs now, during `/speckit-plan` — rejected: out of step
  with 001's own precedent, and risks low-quality/rushed research inside
  a planning pass rather than a dedicated, careful implementation task.

## 6. `track_and_field`'s fate on the Track split (FR-002, FR-049)

**Decision**: Hard-delete the pre-split, unified `"track_and_field"`
`SportName` and any `Team`/`Game`/`RosterEntry`/stat rows under it via
migration — bundled into the same Migration 3 wave as wrestling/golf's
removal (FR-039), not a separate migration.

**Rationale**: `/speckit-analyze` flagged this as an unaddressed gap —
spec 002 introduces two new, independent Track sports (`"track"`,
`"outdoor_track"`) but never said what happens to the `SportName` value
they replace. `/speckit-clarify` round 2 confirmed (same pattern as
wrestling/golf) that no real, non-preview/test `track_and_field` data
exists, which settles the question the same way it settled wrestling/
golf's: hard-delete is safe precisely because there's nothing real to
lose or migrate. Bundling into the existing Migration 3 avoids a fourth
migration for what is structurally the identical operation (delete by FK
order) already being performed twice in that migration.

**Alternatives considered**:

- Migrate old `track_and_field` rows into `"track"` or `"outdoor_track"`
  — rejected: no real data exists to migrate (confirmed), and even if it
  did, the old unified shape can't determine indoor vs. outdoor
  attribution after the fact — a lossy, ambiguous migration for no actual
  benefit.
- Leave `track_and_field` in the `SportName` union, unused — rejected:
  dead code (constitution QA-005), and a landmine for a future reader who
  might assume it's still a live, supported sport.
