# Phase 1 Data Model: Varsity Sports Hub (v1)

Entities below are derived from `spec.md`'s Key Entities section, refined
with the research decisions in `research.md` (admin auth, audit-trail
completeness). Per Approach C (fork-per-school), this schema is deployed
fresh per school — there is no `schools` table; a school's identity lives
in `config/school.config.ts` at the deployment level, not as DB rows.

```
                         ┌───────────────┐
                         │    Season      │
                         │ id, label,     │
                         │ start, end     │
                         └───────┬───────┘
                                 │ 1
                                 │
                                 │ many
                         ┌───────▼───────┐
                         │     Team       │
                         │ id, sport,     │
                         │ gender,        │
                         │ season_id (FK) │
                         └───┬───────┬───┘
                     many │           │ many
             ┌────────────┘           └────────────┐
             ▼                                      ▼
   ┌──────────────────┐                    ┌────────────────┐
   │   RosterEntry      │  many        1    │      Game        │
   │ athlete_id (FK)    │◀─────┐            │ id, team_id (FK),│
   │ team_id (FK)       │      │            │ opponent, date,  │
   └─────────┬──────────┘      │            │ game_status,     │
             │ many             │            │ external_id,     │
             ▼                  │            │ pin_hash,        │
   ┌──────────────────┐         │            │ pin_revoked      │
   │     Athlete        │        │            └────────┬─────────┘
   │ id, first_name,    │        │                     │ 1
   │ last_name, grade   │        │                many │
   └────────────────────┘        │            ┌────────▼─────────┐
                                  └────────────│  Per-Sport Stat   │
                                   (via         │  (e.g. Field-     │
                                   RosterEntry) │  HockeyStat,      │
                                                │  TrackStat, ...)  │
                                                │ game_id (FK),     │
                                                │ athlete_id (FK),  │
                                                │ <sport columns>   │
                                                └───────────────────┘
                                                          ▲
                                                          │ 1
                                                ┌─────────┴─────────┐
                                                │ ContributionRecord │
                                                │ game_id (FK),      │
                                                │ contributor_name,  │
                                                │ action, resource,  │
                                                │ ip_address,        │
                                                │ created_at         │
                                                └────────────────────┘
```

## Entities

### Season
- `id` (PK)
- `label` — e.g., "Fall 2026"
- `start_date`, `end_date`
- Shared across every team competing in that season.

### Team
- `id` (PK)
- `sport` — enum, v1 scope: every Belmont varsity sport **except** football
  and basketball, explicitly including track and cross-country
- `gender` — `boys` | `girls` (FR-017: distinct teams, never combined)
- `season_id` (FK → Season)
- Uniqueness: `(sport, gender, season_id)` is unique — no duplicate teams
  for the same sport/gender/season.

### Athlete
- `id` (PK)
- `first_name`, `last_name`
- `grade` (optional)
- Created and maintained manually by the administrator at the start of each
  season (per Clarifications session, spec.md) — never sourced from the
  external schedule system, never created ad hoc during stat entry.

### RosterEntry
- `athlete_id` (FK → Athlete)
- `team_id` (FK → Team)
- Composite key `(athlete_id, team_id)`. A multi-sport athlete has one
  `RosterEntry` per team they're on — the shared stat-aggregation interface
  (see below) joins across these to build a season rollup.

### Game
- `id` (PK)
- `team_id` (FK → Team)
- `opponent`, `date`, `home_away`
- `game_status` — enum: `scheduled` → `awaiting_stats` → `stats_submitted`
  → `corrected` (state machine below)
- `external_source_id` — the external schedule source's identifier for this
  game, used to detect duplicates on re-sync and to know when the source
  has (or hasn't) posted a result (FR-013, FR-014)
- `pin_hash` — the game's access code, hashed (not stored in plaintext); a
  6-digit code (AMENDED 2026-09-07, was 4 digits). **Note**: rate limiting
  on PIN attempts was removed at the founder's direction the same day
  (research.md #3) — the 6-digit length (1,000,000 combinations vs.
  4-digit's 10,000) is now the code's only defense against guessing, which
  is a weaker posture than spec.md FR-007 describes ("further attempts
  must be temporarily blocked"); FR-007 itself was not formally revised
- `pin_revoked` — boolean, settable by the administrator (FR-008)

**State machine** (`game_status`):
```
scheduled ──(game date passes, no submission)──▶ awaiting_stats
awaiting_stats ──(crew submits)──▶ stats_submitted
stats_submitted ──(crew edits, same PIN)──▶ corrected
corrected ──(crew edits again)──▶ corrected (stays)
```
Invalid transition: a submission can never move a game backward (e.g.,
`stats_submitted` → `awaiting_stats`) — a rejected/empty submission
(FR-010) simply doesn't transition the state at all.

### Per-Sport Stat tables (one per sport category)
- `game_id` (FK → Game), `athlete_id` (FK → Athlete)
- Sport-specific typed columns (e.g., goals/assists for field hockey,
  time/place for swim events). **Exact column sets for track and
  cross-country require the sizing exercise already identified as a
  blocking prerequisite in the eng review (T0) — this is an implementation
  task, not a plan-level decision, since it depends on enumerating
  Belmont's actual competed events.**
- Write path: all per-sport stat rows for one game-submission are written
  in a single DB transaction (ARCH-005/006) — either the whole submission
  succeeds or none of it is persisted.

### ContributionRecord
- `game_id` (FK → Game)
- `contributor_name` — self-reported, not authenticated (FR-009)
- `action` — `submit` | `edit` (research.md #2, ARCH-002)
- `resource` — the game ID, denormalized for direct audit-trail queries
  (ARCH-002)
- `ip_address` — captured automatically server-side (research.md #2)
- `created_at`
- Concurrent submissions to the same game are resolved last-write-wins
  (FR-027); the sequence of `ContributionRecord` rows for a game makes an
  overwrite visible after the fact.

### AdminSession (not a persisted entity)
- Implemented as a signed, stateless httpOnly cookie issued after a
  successful admin-secret check (research.md #1) — no `admin_sessions`
  table, since there's exactly one administrator and no need to enumerate
  or revoke individual sessions server-side (a rotated secret invalidates
  all sessions at once, which is sufficient at this scale).

### SeasonRollup (computed, not persisted)
- Derived at read-time by the shared stat-aggregation interface: for a
  given athlete, join their `RosterEntry` rows to their `Game`/per-sport-
  stat rows across every team they're on, and compute the "X of Y games
  recorded" count (FR-004) from `game_status` values.
