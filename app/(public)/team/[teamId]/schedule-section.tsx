"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { GameCard, type GameCardData } from "@/components/game-card";
import { CompactGameRow } from "@/components/compact-game-row";
import type { SportName } from "@/config/school.config";

/**
 * design-overhaul follow-up: the schedule is user-friendly by default —
 * next game plus recent results, most recent first, nothing further into
 * the future than the next scheduled game (no schedule-spoiling). "Show
 * full schedule" expands to every game, in a denser one-line-per-game
 * format so a full season stays scannable.
 */
export function ScheduleSection({
  previewGames,
  allGames,
  sport,
}: {
  previewGames: GameCardData[];
  allGames: GameCardData[];
  sport: SportName;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = allGames.length > previewGames.length;

  return (
    <>
      {previewGames.length === 0 ? (
        <p className="mt-4 text-gray-500">No games yet this season.</p>
      ) : expanded ? (
        <ul className="mt-4 divide-y divide-gray-50">
          {allGames.map((g) => (
            <CompactGameRow key={g.gameId} game={g} />
          ))}
        </ul>
      ) : (
        <ul className="mt-4 divide-y divide-gray-100">
          {previewGames.map((g) => (
            <GameCard key={g.gameId} game={g} sport={sport} />
          ))}
        </ul>
      )}
      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="font-display mt-3 flex items-center gap-1 text-xs font-semibold tracking-widest text-maroon uppercase hover:underline"
        >
          {expanded ? (
            <>
              Show less <ChevronUp size={14} />
            </>
          ) : (
            <>
              Show full schedule <ChevronDown size={14} />
            </>
          )}
        </button>
      )}
    </>
  );
}
