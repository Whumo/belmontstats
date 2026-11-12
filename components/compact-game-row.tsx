import Link from "next/link";
import type { GameCardData } from "@/components/game-card";
import { formatOpponentName } from "@/lib/game/labels";

const RESULT_STYLE = {
  win: "text-[#6B0F1A] dark:text-[#fca5a5]",
  loss: "text-[#b91c1c] dark:text-[#f87171]",
  tie: "text-[#92400e] dark:text-[#fcd34d]",
  none: "text-gray-400 dark:text-gray-500",
} as const;

function resultLetter(
  teamScore: number | null,
  opponentScore: number | null,
): { letter: string; kind: keyof typeof RESULT_STYLE } {
  if (teamScore === null || opponentScore === null) {
    return { letter: "—", kind: "none" };
  }
  if (teamScore > opponentScore) return { letter: "W", kind: "win" };
  if (teamScore < opponentScore) return { letter: "L", kind: "loss" };
  return { letter: "T", kind: "tie" };
}

/**
 * design-overhaul follow-up: the "full schedule" expanded view's row —
 * one line per game, no status pill/edit control, so a full season (20-30+
 * games) stays scannable instead of repeating GameCard's fuller layout.
 */
export function CompactGameRow({ game }: { game: GameCardData }) {
  const { letter, kind } = resultLetter(game.teamScore, game.opponentScore);
  return (
    <li>
      <Link
        href={`/box-score/${game.gameId}`}
        className="flex items-center gap-3 py-1.5 text-sm hover:underline"
      >
        <span className="w-20 shrink-0 font-mono text-xs text-gray-500">
          {game.date}
        </span>
        <span
          className={`w-4 shrink-0 text-center font-mono text-xs font-bold ${RESULT_STYLE[kind]}`}
        >
          {letter}
        </span>
        <span className="min-w-0 flex-1 truncate text-navy">
          vs. {formatOpponentName(game.opponent)} ({game.homeAway})
        </span>
        {game.teamScore !== null && game.opponentScore !== null && (
          <span className="shrink-0 font-mono text-xs text-gray-500">
            {game.teamScore}-{game.opponentScore}
          </span>
        )}
      </Link>
    </li>
  );
}
