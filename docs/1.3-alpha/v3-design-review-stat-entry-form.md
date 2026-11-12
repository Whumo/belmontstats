# Design Review: Soccer Stat-Entry Form + Shot Chart (v3, item 2.3)

Partial `/plan-design-review` session, 2026-09-15–19. Scope: the reference
design for v3's stat-set audit (item 2.3) — soccer chosen as the most
complex sport (goals/shots/cards/shot-map all at once) to validate before
deciding whether the other 7 sport forms become a generalized config-driven
renderer or hand-built copies of the same pattern (that decision was put on
Hold pending this review — see "Still open" below, it remains unresolved).

**Status:** cut short by founder direction to move on to the rest of the v3
roadmap. Passes 3 (User Journey), 4 (AI Slop), 5 (Design System Alignment),
and 6 (Responsive & Accessibility) were evaluated informally, not run to
completion with individual sign-off on every finding — treat this doc as a
strong starting point, not a finished review. Wireframe artifact (updated
through v3 of the published page, all changes below already applied):
https://claude.ai/artifact/6nisN2Rqu5ZydmHm8bYdPr

## Premise correction (important — changes the whole design problem)

Initial framing assumed live, in-game, one-handed entry under time pressure
(matching `docs/v1/v1-design.md`'s "used one-handed at a field" language).
**Founder corrected this:** stats are transcribed from a paper sheet
**after** the game, not entered live (confirmed against `TODOS.md`'s P3
"Live in-app data entry" item — v1 stays paper-first by design). The real
problem is **transcription fatigue** (getting through ~20 athletes × 9
fields accurately without losing your place), not real-time capture
urgency. This reopens the device assumption too — post-game entry could
plausibly happen on a laptop, not just a phone (see "Still open" below).

## Grounding (current codebase, before this review)

- Today's soccer entry form (`app/entry/[gameId]/entry-form.tsx` +
  `flat-athlete-fields.tsx`) is a flat 4-field grid per athlete (Goals,
  Assists, Shots, Saves), one `<fieldset>` card per roster athlete, stacked
  in one long scroll. No team-level stats exist as a concept anywhere in
  the entry form today.
- Target stat set (`belmont-stat-sets-tracked.md`) needs ~9 individual
  fields (adds Shots on Goal, Fouls Committed, Fouls Drawn, Yellow/Red
  Cards, a shot/goal map, goalkeeper-only Saves/Goals Allowed) plus 9
  team-level fields (Corner Kicks, Fouls, Offsides, Cards, team shot map,
  Shots Saved by opponent) that don't exist in the UI at all today.
- Naively adding all of this to the existing flat-grid pattern would mean
  ~20 athletes × 9 fields (180 inputs) in one scroll plus a bolted-on team
  section — exactly the "wall of boxes" the founder wanted to avoid.

## Decisions made (applied to the wireframe)

1. **Team/individual split, team stats after the roster** — team totals
   are filled in last, matching how a paper sheet's team summary line
   usually comes after the individual play-by-play.
2. **Team totals are auto-tallied, not re-typed.** Goals, Shots, Shots on
   Goal, Fouls, Yellow Cards, Red Cards are the 6 stats that exist on both
   the individual and team lists (per the stat-sets doc) — the team card
   now shows these as **live computed totals** (sum of every athlete's
   entry), not a second manually-typed number. Corner Kicks, Offsides, and
   Shots Saved (opponent) have no individual counterpart, so those stay
   manual, team-only fields.
3. **"Unattributed" bucket** — a special row at the bottom of the roster
   list (dashed "?" badge, muted styling, clearly not a real player) with
   the same 6 tallyable fields, for when the crew member catches a foul or
   card but not who committed it. This also **eliminates the
   team-vs-roster reconciliation problem outright** — there's no longer a
   second independently-typed number that could disagree with the roster,
   since the team total *is* the sum by construction.
4. **Athlete rows collapse to an accordion** (jersey number, name, a
   done/not-done status circle, tap to expand) instead of all ~20 athletes
   fully expanded at once. Expanded fields split into a **Primary tier**
   (Goals, Assists, Shots on Goal) and a **Secondary tier** (Shots, Fouls
   Drawn/Committed, Yellow/Red Card) so the 9 fields don't read as equal
   weight.
5. **Goalkeeper fields are conditional** — a toggle per athlete reveals
   Saves/Goals Allowed only when switched on, instead of showing two
   fields that are almost always zero for 17 of 18 players.
6. **Progress indicator** — a sticky header shows "N / 18 recorded" with a
   fill bar, driven by which athletes have any non-zero field.
7. **Shot chart is a separate tab**, not inline with goal entry (founder
   choice — keeps the two passes over the data independent rather than
   coupling a spatial tap interaction into the middle of numeric entry).
   Tap the pitch → pick who took the shot + outcome (Goal/On Target/Off
   Target/Blocked, color-coded) → marker placed, logged in a list below.
8. **Autosave/draft persistence — approved, not yet built.** A session is
   real work (10-15 min); losing it to a locked phone or an accidental
   navigation is a real risk now that this is confirmed post-game (not a
   quick live glance). Needs to land as an actual requirement in whatever
   spec covers this screen's implementation.
9. **Goals, Shots, and Shots on Goal are never typed as numbers — they're
   derived entirely from the shot chart**, for both individual athletes and
   the team total. Same "collect once, tally automatically" principle as
   the team-stats rollup, extended to the shot chart itself: a shot marker
   already captures who shot and the outcome, so a separate numeric field
   for the same event would be double entry. Each athlete's panel now
   shows a read-only "Shooting" summary (Goals/Shots/SOG, computed by
   filtering shot-chart markers by athlete) plus a "Log a shot for
   [name] →" button that jumps to the Shot Chart tab with that athlete
   pre-selected. "Unattributed" is now also a selectable option in the
   shot chart's athlete picker, for a shot whose shooter wasn't caught.
   Each athlete's remaining manual fields shrink to Assists, Fouls Drawn,
   Fouls Committed, Yellow Card, Red Card — the tier split (Primary/
   Secondary) was dropped since 5 same-weight fields didn't need it
   anymore.
10. **Color-token bug found and fixed in the wireframe itself:** `--navy`
   was doing double duty as both a solid-surface background (the header
   bar) and a text/icon accent color, and got redefined for dark-mode text
   contrast in a way that also broke the header's background. Fixed by
   splitting into `--navy` (fixed brand color, same in both themes — the
   real app has no dark mode yet per `docs/v1/v1-design.md`) and a
   separate `--navy-accent` token for text/icon-on-card use, which is the
   only one that needs to adapt for dark-mode legibility. Worth carrying
   this token split into the real implementation if/when dark mode is ever
   built, to avoid reintroducing the same bug.

## Still open (not resolved this session — needs follow-up before/during build)

- **Shot-chart deletion/undo UX** — founder flagged the current "✕ to
  remove a placed shot" interaction as bad (no confirmation, no undo,
  easy to lose a correctly-placed shot by mis-tap). Needs a real redesign
  pass, not attempted here.
- **Stepper touch targets are undersized** — the +/− buttons are 32px
  (26px in the compact secondary-tier grid), under the project's own
  44px-minimum rule (`docs/v1/v1-design.md`). Not fixed in the wireframe;
  a real fix needs to resolve the tension between 44px targets and 3
  fields fitting per row on a 400px-wide screen (wider single-column
  fields, fewer per row, or a different input control entirely are all
  options — not decided).
- **Stepper vs. bare number input** — the wireframe introduces a new
  `stepper` (+/− button pair) component that doesn't exist in the current
  codebase (today's `FlatAthleteFields` uses bare number inputs). Founder
  hasn't confirmed whether to keep steppers (better for thumb use, avoids
  the mobile number keyboard popping up repeatedly) or match the existing
  bare-input convention.
- **New "done" status color** — the roster accordion's done/not-done
  circle introduces a green semantic color (`--good`/`--good-bg`) not in
  `docs/v1/v1-design.md`'s token table at all. Needs a real contrast
  verification and a decision on whether to add it as a new documented
  token or reuse an existing one (e.g. a navy or amber treatment) before
  this ships.
- **Shot chart has no non-pointer fallback** — it's a purely tap-to-place
  spatial interaction with no keyboard or screen-reader path. Not designed
  yet.
- **Device/layout scope given the post-game correction** — since this is
  no longer necessarily live, one-handed, phone-only entry, is a
  desktop/tablet layout (e.g. a 2-column view, like `/admin/rosters`'s
  existing desktop pattern) worth designing, or does this stay
  phone-first-only regardless? Not decided.
- **Generalize-if-proven decision (the original question this whole
  review was meant to resolve) is still open.** Soccer's reference design
  now exists and has been through one round of real feedback, but the
  founder hasn't yet confirmed whether to (a) build a config-driven
  generator for the remaining 7 sport forms based on this pattern, or (b)
  hand-build each one matching this visual language. Needs a decision
  before item 2.3's full stat-set audit can be scoped.

## Not covered in this review

Passes 3 (User Journey & Emotional Arc storyboard), 4 (AI Slop Risk
checklist), 5 (Design System Alignment beyond the token fixes above), and
6 (Responsive & Accessibility beyond the two gaps named above) were not
run to completion. Re-run `/plan-design-review` against this doc + the
current wireframe before treating item 2.3 as build-ready.
