import { Calendar } from "lucide-react";
import Link from "next/link";
import { schoolConfig } from "@/config/school.config";
import { getTodaysGames } from "@/lib/db/public-reads";
import { formatOpponentName, formatSportLabel, formatStatusLabel } from "@/lib/game/labels";
import { EditGameButton } from "@/components/edit-game-button";
import { SearchForm } from "@/app/(public)/search/search-form";
import { HeroSlideshow } from "./hero-slideshow";

export const revalidate = 300;

export default async function HomePage() {
  const games = await getTodaysGames();

  return (
    <main className="space-y-8">
      <section className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl border border-gray-100 bg-white p-6 shadow-sm md:grid-cols-12 md:p-10">
        <div className="md:col-span-7">
          <h1 className="athletic-title text-3xl leading-none font-bold text-navy md:text-5xl">
            {schoolConfig.name}{" "}
            <span className="text-maroon-light">Varsity Athletics</span>{" "}
            Standings
          </h1>
          <p className="mt-4 max-w-md text-gray-600">
            Schedules, box scores, and season stats for every{" "}
            {schoolConfig.fullName} varsity team.
          </p>
          <div className="mt-6">
            <SearchForm />
          </div>
        </div>
        <div className="flex justify-center md:col-span-5">
          <HeroSlideshow images={schoolConfig.heroImages} />
        </div>
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="font-display flex items-center gap-2 text-base font-semibold tracking-wider text-navy uppercase">
          <Calendar size={16} className="text-maroon" />
          Today&apos;s Games
        </h2>
        {games.length === 0 ? (
          <p className="mt-4 text-gray-500">No games today.</p>
        ) : (
          <ul className="mt-4 divide-y divide-gray-100">
            {games.map((g) => (
              <li key={g.gameId} className="flex items-center gap-3 py-3 text-sm">
                <Link
                  href={`/team/${g.teamId}`}
                  className="min-w-0 flex-1 hover:underline"
                >
                  <span className="block font-semibold text-navy">
                    {formatSportLabel(g.sport, g.gender)}
                  </span>
                  <span className="text-gray-500">
                    vs. {formatOpponentName(g.opponent)} ({g.homeAway})
                  </span>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/box-score/${g.gameId}`}
                    className="font-mono text-xs font-bold tracking-wide text-maroon uppercase hover:underline"
                  >
                    {formatStatusLabel(g.status)}
                  </Link>
                  <EditGameButton
                    gameId={g.gameId}
                    status={g.status}
                    sport={g.sport}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
