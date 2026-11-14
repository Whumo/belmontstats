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
    <main className="grid gap-3.5">
      <div className="px-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Teams</h1>
        <p className="mt-1 text-[0.9375rem] text-muted">
          Pick a varsity program to see its schedule, roster and season leaders.
        </p>
      </div>

      {teams.length === 0 ? (
        <section className="rounded-panel bg-panel p-4">
          <p className="text-muted">No teams set up yet.</p>
        </section>
      ) : (
        SEASON_ORDER.filter((season) => grouped[season].length > 0).map(
          (season) => (
            <section
              key={season}
              className="rounded-panel bg-panel px-4 pt-3.5 pb-4"
            >
              <h2 className="text-[1.0625rem] font-bold">
                {SEASON_HEADINGS[season]} season
              </h2>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {grouped[season].map((group) => (
                  <div
                    key={`${season}-${group.sport}`}
                    className="rounded-tile bg-raise p-3"
                  >
                    <h3 className="px-1 text-sm font-semibold text-muted">
                      {group.sportLabel}
                    </h3>
                    <ul className="mt-1.5 space-y-1.5">
                      {group.teams.map((t) => (
                        <li key={t.teamId}>
                          <Link
                            href={`/team/${t.teamId}`}
                            className="flex min-h-11 items-center gap-3 rounded-ctl bg-panel p-2 transition-colors hover:bg-track"
                          >
                            <SportIconBadge sport={t.sport} gender={t.gender} />
                            <span className="font-semibold">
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
