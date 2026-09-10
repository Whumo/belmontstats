# Contract: Admin Roster & Season/Team Management

**Routes**: `POST /api/admin/rosters` (one-at-a-time + search/reuse), `POST
/api/admin/rosters/bulk` (CSV/paste import), `POST /api/admin/season-teams`
(season/team creation) — all under `app/admin/(protected)/rosters/page.tsx`

**Maps to**: FR-007, FR-019, FR-020, FR-021, FR-022, FR-023

**Auth**: Existing admin-session check (`hasValidAdminSession()`), same as
every route under `app/admin/(protected)/` — no new auth mechanism.

## Search — `GET /api/admin/rosters/search?name=&grade=`

Called by the client as the name field loses focus / after a debounce
(FR-022), not on every keystroke.

**Response** (exact match found):

```json
{ "match": { "athleteId": "uuid", "firstName": "Sarah", "lastName": "Chen", "grade": 11 } }
```

**Response** (no match, or 2+ ambiguous matches — FR-022, Section 2A):

```json
{ "match": null }
```

Matching is exact, case-insensitive, whitespace-trimmed on
`(firstName + " " + lastName, grade)`. 2+ exact matches are treated
identically to zero matches — the client never receives a disambiguation
list.

## One-at-a-time create — `POST /api/admin/rosters`

```json
{ "teamId": "uuid", "firstName": "Sarah", "lastName": "Chen", "grade": 11, "reuseAthleteId": "uuid | null" }
```

- If `reuseAthleteId` is present: creates a `RosterEntry` linking the
  existing `Athlete` to `teamId`. Does NOT re-validate the name/grade
  match server-side beyond confirming the athlete exists — the client
  already confirmed via the Search response, and re-validating would risk
  a race if the athlete's record changed between search and submit
  (acceptable: last-write-wins, same posture as 001's box-score
  concurrent-submission handling).
- If `reuseAthleteId` is `null`: creates a new `Athlete` row, then the
  `RosterEntry`.
- Writes a `ContributionRecord` (`action: "create"`, `resource:
  rosterEntryId`).

**Success**: `201 { "athleteId": "uuid", "rosterEntryId": "..." }`
**Failure**: `400 EmptyNameError` ("Name required") | `400
InvalidGradeError` ("Grade must be 9-12")

## Bulk CSV/paste import — `POST /api/admin/rosters/bulk`

```json
{ "teamId": "uuid", "paste": "Sarah Chen,11\nJordan Lee,10\nBad Row Here" }
```

- One `name,grade` line per athlete, no header row (FR-021).
- Each line is validated and committed **independently** — this is
  explicitly NOT one all-or-nothing transaction (plan.md's Constitution
  Check, ARCH-005/006 exception). A malformed line never blocks a valid
  one elsewhere in the same paste.
- No search/reuse step — every valid line always creates a new `Athlete`
  (FR-021, FR-022's carve-out).

**Response** — line-by-line result list (FR-021 AMENDED, design review):

```json
{
  "results": [
    { "line": "Sarah Chen,11", "status": "added", "athleteId": "uuid" },
    { "line": "Jordan Lee,10", "status": "added", "athleteId": "uuid" },
    { "line": "Bad Row Here", "status": "failed", "reason": "Missing comma" }
  ]
}
```

Never a bare summary count — the client renders this list directly (see
`docs/v2/v2-design.md`).

## Season/Team creation — `POST /api/admin/season-teams`

```json
{ "sport": "soccer", "gender": "girls", "seasonLabel": "Fall 2026", "seasonType": "fall", "startDate": "2026-09-01", "endDate": "2026-11-15" }
```

- `sport` MUST already exist in `config/school.config.ts`'s `SportName`
  union — Rugby/Track/Outdoor Track (new `SportName` values this feature
  introduces) require the code deploy first; this endpoint does not
  substitute for that (FR-019, User Story 7 Acceptance Scenario 2).
- If a `Season` matching `(seasonLabel, seasonType)` doesn't exist, it's
  created alongside the `Team`; if it does, the new `Team` attaches to it.
- On success, calls `safeRevalidatePath` for the affected public team page
  and the team-listing page — on-demand revalidation, not a wait for the
  next scheduled ISR window (FR-020).

**Success**: `201 { "teamId": "uuid", "seasonId": "uuid" }` — client shows
the inline "created and live" confirmation (FR-020 AMENDED) and stays on
the form.
**Failure**: `400 InvalidSportError` (sport/gender combo not in
`schoolConfig.sports`) | `409 DuplicateTeamError` ("This team already
exists for that season")

## Roster-completion dashboard — `GET /api/admin/rosters/dashboard`

Returns every `Team`, grouped by whether it has ≥1 `RosterEntry` (FR-023).

```json
{
  "needsRoster": [{ "teamId": "uuid", "label": "Boys Cross Country" }],
  "started": [{ "teamId": "uuid", "label": "Girls Soccer", "count": 14 }]
}
```

When `needsRoster` is empty, the client shows positive confirmation copy
("All teams have rosters — nothing needs attention") instead of an empty
list — decided in CEO review Section 11A, carried into `docs/v2/
v2-design.md`. Each team row in the client is clickable, jumping directly
into that team's roster-entry form pre-selected (FR-023 AMENDED, design
review Pass 7) — this endpoint's response is what populates that
navigation, not a separate lookup.
