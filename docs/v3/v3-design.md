# Design System Notes

Running notes on UI conventions established during the v3 roadmap, so
future work follows them by default instead of re-deriving them per page.

## List-row cards: 3 structurally separate regions

**Established by**: `components/game-card.tsx` (003-v3-roadmap/design-overhaul, FR-002).

**The rule**: any list row that combines a status/result indicator, the
row's main identifying text, and one or more interactive controls MUST
split those into three separate flex children — **result, info,
actions** — rather than one flat `flex-wrap` row.

```tsx
<li className="flex items-stretch gap-3 py-3">
  <div className="w-12 shrink-0 ...">{/* result */}</div>
  <Link className="min-w-0 flex-1 ...">{/* info — only this wraps */}</Link>
  <div className="flex shrink-0 items-center gap-2">{/* actions */}</div>
</li>
```

**Why**: the pre-v3 pattern was one flat `flex-wrap` row mixing all three
concerns. At narrow widths or with long opponent names, wrapping text
could push into the result indicator or the action buttons, producing
visually overlapping/colliding content — this was a real, repeatedly-hit
bug (the original motivating case for `game-card.tsx`, and independently
rediscovered in the homepage's "Today's Games" row during
`admin-panel-ux`'s work, T017).

**Rules for each region**:

- **Result** (`shrink-0`, fixed width): a compact, glanceable indicator —
  a letter grade, a status glyph, a score. Never wraps.
- **Info** (`flex-1 min-w-0`): the only region that wraps. Contains the
  row's main identifying text (who/what/when). `min-w-0` is required —
  without it, a flex child won't shrink below its content's natural
  width and can force the row to overflow instead of wrapping.
- **Actions** (`shrink-0`): buttons/controls. Never wraps, never gets
  pushed around by the info region's text length.

**Known adopters**: `components/game-card.tsx` (team page schedule,
`design-overhaul`). Apply this pattern to any new list-row UI before
inventing a new layout.
