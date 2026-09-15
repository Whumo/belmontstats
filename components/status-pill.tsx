import type { GameStatus } from "@/lib/game/effective-status";
import { formatStatusLabel } from "@/lib/game/labels";
import { tierClassName } from "@/lib/game/status-pill-tier";

const BASE =
  "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase";

/** docs/v1/v1-design.md "Badges/pills" — mono uppercase pill, used for game status everywhere. 3-tier treatment per FR-042, see lib/game/status-pill-tier.ts. */
export function StatusPill({ status }: { status: GameStatus }) {
  return (
    <span className={`${BASE} ${tierClassName(status)}`}>
      {formatStatusLabel(status)}
    </span>
  );
}
