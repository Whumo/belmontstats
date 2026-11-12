import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SportIconBadge } from "@/components/sport-icon-badge";
import { formatOpponentName, formatSportLabel } from "@/lib/game/labels";
import type { Gender, SportName } from "@/config/school.config";

export interface RecentResultItem {
  gameId: string;
  teamId: string;
  sport: SportName;
  gender: Gender;
  opponent: string;
  homeAway: "home" | "away";
  date: string;
  teamScore: number | null;
  opponentScore: number | null;
}

interface RecentResultsStripProps {
  results: RecentResultItem[];
}

export function RecentResultsStrip({ results }: RecentResultsStripProps) {
  if (results.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-6 text-sm text-gray-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-gray-400">
        No completed game scores recorded yet this season.
      </div>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-bold tracking-wider text-navy uppercase dark:text-slate-100">
          Recent Results
        </h2>
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">
          Last {results.length} games
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 pt-1 scrollbar-thin">
        {results.map((res) => {
          const hasScore =
            res.teamScore !== null && res.opponentScore !== null;
          const isWin =
            hasScore && (res.teamScore as number) > (res.opponentScore as number);
          const isLoss =
            hasScore && (res.teamScore as number) < (res.opponentScore as number);
          const isTie =
            hasScore && (res.teamScore as number) === (res.opponentScore as number);

          let outcomeBadge = null;
          if (hasScore) {
            if (isWin) {
              outcomeBadge = (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-100 font-mono text-xs font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                  W
                </span>
              );
            } else if (isLoss) {
              outcomeBadge = (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-red-200 bg-red-100 font-mono text-xs font-bold text-red-700 dark:border-red-900/60 dark:bg-red-950/80 dark:text-red-400">
                  L
                </span>
              );
            } else if (isTie) {
              outcomeBadge = (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-amber-100 font-mono text-xs font-bold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                  T
                </span>
              );
            }
          }

          return (
            <Link
              key={res.gameId}
              href={`/box-score/${res.gameId}`}
              className="group relative flex min-w-[240px] shrink-0 flex-col justify-between rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm transition hover:border-maroon/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-maroon-light"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SportIconBadge
                    sport={res.sport}
                    gender={res.gender}
                    size="sm"
                  />
                  <span className="font-medium text-xs text-navy dark:text-slate-100">
                    {formatSportLabel(res.sport, res.gender)}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-gray-400 dark:text-gray-400">
                  {res.date}
                </span>
              </div>

              <div className="my-2.5 flex items-center justify-between">
                <div className="min-w-0 flex-1 truncate pr-2">
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                    {res.homeAway === "home" ? "vs." : "@"}{" "}
                    {formatOpponentName(res.opponent)}
                  </p>
                </div>
                {hasScore ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-sm font-bold text-navy dark:text-slate-100">
                      {res.teamScore} - {res.opponentScore}
                    </span>
                    {outcomeBadge}
                  </div>
                ) : (
                  <span className="font-mono text-xs text-gray-400">Final</span>
                )}
              </div>

              <div className="flex items-center justify-end text-[11px] font-semibold text-maroon group-hover:underline dark:text-maroon-light">
                Box score
                <ChevronRight size={12} className="ml-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
