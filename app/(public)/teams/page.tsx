import Link from "next/link";
import {
  getAllTeams,
  type SeasonType,
  type TeamListing,
} from "@/lib/db/public-reads";
import { formatSportLabel } from "@/lib/game/labels";
import { SportIconBadge } from "@/components/sport-icon-badge";

export const revalidate = 300;

const SEASON_HEADINGS: Record<SeasonType, string> = {
  fall: "Fall",
  winter: "Winter",
  spring: "Spring",
};

const SEASON_ORDER: SeasonType[] = ["fall", "winter", "spring"];

function groupBySeason(teams: TeamListing[]): Record<SeasonType, TeamListing[]> {
  const groups: Record<SeasonType, TeamListing[]> = {
    fall: [],
    winter: [],
    spring: [],
  };
  for (const t of teams) {
    groups[t.seasonType].push(t);
  }
  return groups;
}

export default async function TeamsPage() {
  const teams = await getAllTeams();
  const grouped = groupBySeason(teams);

  return (
    <main className="space-y-6">
      <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
        Teams
      </h1>

      {teams.length === 0 ? (
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <p className="text-gray-500">No teams set up yet.</p>
        </section>
      ) : (
        SEASON_ORDER.filter((season) => grouped[season].length > 0).map(
          (season) => (
            <section
              key={season}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <h2 className="font-display text-base font-semibold tracking-wider text-navy uppercase">
                {SEASON_HEADINGS[season]}
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {grouped[season].map((t) => (
                  <li key={t.teamId}>
                    <Link
                      href={`/team/${t.teamId}`}
                      className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-gray-50"
                    >
                      <SportIconBadge sport={t.sport} gender={t.gender} />
                      <span className="font-semibold text-navy">
                        {formatSportLabel(t.sport, t.gender)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ),
        )
      )}
    </main>
  );
}
