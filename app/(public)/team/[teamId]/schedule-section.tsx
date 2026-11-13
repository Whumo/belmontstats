"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { GameCard, type GameCardData } from "@/components/game-card";
import type { SportName } from "@/config/school.config";

/**
 * Displays the last 12 games by default, with a "See full schedule" tab
 * so visitors can view the entire season schedule for every team and season.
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
  const displayedGames = expanded ? allGames : previewGames;

  return (
    <>
      {allGames.length > 0 && (
        <div
          role="tablist"
          aria-label="Schedule view"
          className="mt-4 inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-slate-800 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!expanded}
            onClick={() => setExpanded(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              !expanded
                ? "bg-navy text-white shadow-2xs dark:bg-maroon"
                : "text-gray-600 hover:text-navy dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            Last 12 Games
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={expanded}
            onClick={() => setExpanded(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              expanded
                ? "bg-navy text-white shadow-2xs dark:bg-maroon"
                : "text-gray-600 hover:text-navy dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            See full schedule ({allGames.length})
          </button>
        </div>
      )}

      {displayedGames.length === 0 ? (
        <p className="mt-4 text-gray-500">No games yet this season.</p>
      ) : (
        <ul className="mt-4 divide-y divide-gray-100 dark:divide-slate-800">
          {displayedGames.map((g) => (
            <GameCard key={g.gameId} game={g} sport={sport} />
          ))}
        </ul>
      )}

      {allGames.length > previewGames.length && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="font-display mt-3 flex items-center gap-1 text-xs font-semibold tracking-widest text-maroon uppercase hover:underline dark:text-rose-400"
        >
          {expanded ? (
            <>
              Show less <ChevronUp size={14} />
            </>
          ) : (
            <>
              See full schedule <ChevronDown size={14} />
            </>
          )}
        </button>
      )}
    </>
  );
}
