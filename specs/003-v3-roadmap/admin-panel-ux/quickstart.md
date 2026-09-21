# Quickstart: Validating Admin Panel UX Improvements

## Prerequisites

- Local dev environment running (`npm run dev`), `.env` configured with `ADMIN_SECRET`.
- `pin_revoke` enum value present (`npm run db:push` after `schema/contribution-record.ts` is modified).
- Logged into `/admin/login`. Seeded dev DB with at least one game, one team with a current roster, and one pending backfill-review athlete group whose name matches a current roster entry (for the "looks fine" path) and one that doesn't (for "needs review").

## Scenario 1 — Edit a game without leaving the list (User Story 1)

1. Go to `/admin/games`, click edit on any game.
2. Change the opponent, save.
3. **Expected**: panel closes, the list reflects the new opponent immediately, no page reload.
4. Try saving with a blank opponent.
5. **Expected**: inline error, panel stays open, other fields retain their values.

## Scenario 2 — PIN status and safe/dangerous actions (User Story 2)

1. On the games list, confirm each row shows PIN status (active/revoked) without opening the edit panel.
2. Click "Regenerate" on a game.
3. **Expected**: a new PIN is issued immediately, no confirmation needed, game stays accessible.
4. Click "Revoke" (inside the edit panel).
5. **Expected**: a confirmation dialog appears stating the crew will lose access; canceling does nothing; confirming sets the game to no valid PIN.

## Scenario 3 — Manual new game creation (User Story 3)

1. Click "+ New Game", fill in team/opponent/date/home-away, submit.
2. **Expected**: the game appears on the list with a generated PIN shown.
3. Attempt to create an identical game (same team/date/opponent) again.
4. **Expected**: rejected as a duplicate.

## Scenario 4 — Admin nav logout and conditional link (User Story 4)

1. On any admin page, confirm a visually distinct logout action is present.
2. Click it.
3. **Expected**: redirected to `/admin/login`, session ended.
4. Visit any public page while logged out.
5. **Expected**: no "Admin" link shown.
6. Log back in, visit a public page.
7. **Expected**: "Admin" link appears (may pop in slightly after initial load).

## Scenario 5 — Backfill review Looks Fine / Needs Review + Add All (User Story 5)

1. Go to `/admin/backfill-review` for a team with both a roster-matched and a non-matched pending athlete group.
2. **Expected**: the matched group appears under "Looks Fine" with a plainly shown inferred grade; the non-matched group appears under "Needs Review".
3. Click "Add All".
4. **Expected**: a confirmation prompt ("Add N athletes at their shown grades?"); confirming shows a pending state, then per-group outcomes.
5. **Expected**: no athlete is added with a silently-defaulted grade — every added athlete's grade was either inferred (shown) or came from the unchanged one-at-a-time "Needs Review" flow.

## Validation commands

```bash
npm run typecheck
npm run test           # unit: grade inference, dedup-key duplicate detection
npm run test:e2e        # E2E: edit game, revoke PIN, new game, logout, add-all
```
