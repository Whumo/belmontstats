# Contract: Shared Formatters

Both added to `lib/game/labels.ts`, alongside the existing `formatSportLabel()`/`formatStatusLabel()`.

## `formatOpponentName(rawName: string): string`

**Behavior** (FR-008):
- If `rawName` ends with `" (XX)"` where `XX` (case-insensitive) equals `schoolConfig.homeState`, strips the suffix: `"Weston (MA)"` → `"Weston"` (when `homeState === "MA"`).
- Otherwise returns `rawName` unchanged, including out-of-state suffixes: `"Exeter (NH)"` stays `"Exeter (NH)"`.
- No suffix present → returned unchanged.

**Callers** (every site of opponent-name display, per FR-008's consistency requirement): team page schedule rows, box score header, search results, the 3 new pages wherever an opponent/game reference appears.

## `formatDuration(seconds: number): string`

**Behavior** (FR-010):
- `< 3600` seconds → `mm:ss.cc` (e.g., `1245.67` → `"20:45.67"`).
- `≥ 3600` seconds → `h:mm:ss.cc` (extension case, not expected in practice per research.md #4).
- Non-finite/negative input: not a valid `resultValue` per existing stat-validation rules (`lib/db/stat-validation.ts`) — this function trusts its input is already validated at the entry boundary (DES-003), no defensive handling needed here.

**Callers**: box score result cells, athlete season summary, the career profile page — anywhere a time-type `resultValue` (cross country/track) renders.
