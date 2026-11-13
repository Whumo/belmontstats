import Link from "next/link";
import {
  getAllTeams,
  type SeasonType,
  type TeamListing,
} from "@/lib/db/public-reads";
import { formatSportLabel, formatSportName } from "@/lib/game/labels";
import { SportIconBadge } from "@/components/sport-icon-badge";
import type { SportName } from "@/config/school.config";

export const revalidate = 300;

const SEASON_HEADINGS: Record<SeasonType, string> = {
  fall: "Fall",
  winter: "Winter",
  spring: "Spring",
};

const SEASON_ORDER: SeasonType[] = ["fall", "winter", "spring"];

interface SportGroup {
  sport: SportName;
  sportLabel: string;
  teams: TeamListing[];
}

function groupBySeasonThenSport(
  teams: TeamListing[],
): Record<SeasonType, SportGroup[]> {
  const seasonBuckets: Record<SeasonType, TeamListing[]> = {
    fall: [],
    winter: [],
    spring: [],
  };
  for (const t of teams) {
    seasonBuckets[t.seasonType].push(t);
  }

  const result: Record<SeasonType, SportGroup[]> = {
    fall: [],
    winter: [],
    spring: [],
  };

  for (const season of SEASON_ORDER) {
    const bySport = new Map<SportName, TeamListing[]>();
    for (const t of seasonBuckets[season]) {
      const existing = bySport.get(t.sport) ?? [];
      existing.push(t);
      bySport.set(t.sport, existing);
    }

    const groups: SportGroup[] = [];
    for (const [sport, sportTeams] of bySport.entries()) {
      const sortedTeams = [...sportTeams].sort((a, b) =>
        a.gender.localeCompare(b.gender),
      );
      groups.push({
        sport,
        sportLabel: formatSportName(sport),
        teams: sortedTeams,
      });
    }

    result[season] = groups.sort((a, b) =>
      a.sportLabel.localeCompare(b.sportLabel),
    );
  }

  return result;
}

export default async function TeamsPage() {
  const teams = await getAllTeams();
  const grouped = groupBySeasonThenSport(teams);

  return (
    <main className="space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="athletic-title text-2xl font-bold text-navy dark:text-slate-100 md:text-3xl">
          Teams
        </h1>
        <p className="text-sm text-gray-600 dark:text-slate-400">
          Select a varsity program by season and sport to view schedules, rosters, and season leaders.
        </p>
      </div>

      {teams.length === 0 ? (
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-gray-500 dark:text-slate-400">No teams set up yet.</p>
        </section>
      ) : (
        SEASON_ORDER.filter((season) => grouped[season].length > 0).map(
          (season) => (
            <section
              key={season}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="border-b border-gray-100 pb-3 dark:border-slate-800">
                <h2 className="font-display text-base font-bold tracking-wider text-navy uppercase dark:text-slate-100">
                  {SEASON_HEADINGS[season]} Season
                </h2>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {grouped[season].map((group) => (
                  <div
                    key={`${season}-${group.sport}`}
                    className="rounded-xl border border-gray-100 bg-gray-50/40 p-4 dark:border-slate-800/80 dark:bg-slate-800/30"
                  >
                    <h3 className="font-display text-xs font-bold tracking-wider text-gray-500 uppercase dark:text-slate-400">
                      {group.sportLabel}
                    </h3>
                    <ul className="mt-2.5 space-y-2">
                      {group.teams.map((t) => (
                        <li key={t.teamId}>
                          <Link
                            href={`/team/${t.teamId}`}
                            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 transition hover:border-maroon/40 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-maroon-light/50"
                          >
                            <SportIconBadge sport={t.sport} gender={t.gender} />
                            <span className="font-semibold text-navy dark:text-slate-100">
                              {formatSportLabel(t.sport, t.gender)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ),
        )
      )}
    </main>
  );
}
