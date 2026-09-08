import type { GameStatus } from "@/lib/game/effective-status";
import { formatStatusLabel } from "@/lib/game/labels";

/** docs/design.md "Badges/pills" — maroon pill, mono uppercase, used for game status everywhere. */
export function StatusPill({ status }: { status: GameStatus }) {
  return (
    <span className="rounded-full bg-maroon px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
      {formatStatusLabel(status)}
    </span>
  );
}
