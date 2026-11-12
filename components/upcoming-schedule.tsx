import Link from "next/link";
import { Calendar, ChevronRight } from "lucide-react";
import { SportIconBadge } from "@/components/sport-icon-badge";
import { formatOpponentName, formatSportLabel } from "@/lib/game/labels";
import type { Gender, SportName } from "@/config/school.config";

export interface UpcomingGameItem {
  gameId: string;
  teamId: string;
  sport: SportName;
  gender: Gender;
  opponent: string;
  homeAway: "home" | "away";
  date: string;
}

interface UpcomingScheduleProps {
  games: UpcomingGameItem[];
}

export function UpcomingSchedule({ games }: UpcomingScheduleProps) {
  if (games.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-6 text-sm text-gray-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-gray-400">
        No upcoming games on the schedule.
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-slate-800">
        <h2 className="font-display flex items-center gap-2 text-base font-semibold tracking-wider text-navy uppercase dark:text-slate-100">
          <Calendar size={16} className="text-maroon dark:text-maroon-light" />
          Upcoming Games
        </h2>
        <Link
          href="/teams"
          className="flex items-center text-xs font-semibold text-maroon hover:underline dark:text-maroon-light"
        >
          View all teams
          <ChevronRight size={14} className="ml-0.5" />
        </Link>
      </div>

      <ul className="divide-y divide-gray-100 dark:divide-slate-800">
        {games.map((g) => (
          <li
            key={g.gameId}
            className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between text-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <SportIconBadge
                sport={g.sport}
                gender={g.gender}
                size="sm"
              />
              <div className="min-w-0">
                <Link
                  href={`/team/${g.teamId}`}
                  className="font-semibold text-navy hover:underline block truncate dark:text-slate-100"
                >
                  {formatSportLabel(g.sport, g.gender)}
                </Link>
                <p className="text-xs text-gray-500 truncate dark:text-gray-400">
                  {g.homeAway === "home" ? "vs." : "@"}{" "}
                  {formatOpponentName(g.opponent)}{" "}
                  <span className="capitalize text-gray-400 dark:text-gray-500">({g.homeAway})</span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pl-11 sm:pl-0">
              <span className="font-mono text-xs font-medium text-gray-500 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-300">
                {g.date}
              </span>
              <Link
                href={`/box-score/${g.gameId}`}
                className="font-mono text-xs font-semibold text-maroon hover:underline shrink-0 dark:text-maroon-light"
              >
                Game details
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
