import { and, asc, desc, eq, gte, isNotNull, isNull } from "drizzle-orm";
import { Calendar, Shield } from "lucide-react";
import Link from "next/link";
import { schoolConfig } from "@/config/school.config";
import { db } from "@/lib/db/client";
import { game, team } from "@/schema";
import { getAllTeams, getTodaysGames } from "@/lib/db/public-reads";
import {
  formatOpponentName,
  formatSportLabel,
  formatSportName,
  formatStatusLabel,
  getActiveSeasonForDate,
} from "@/lib/game/labels";
import { EditGameButton } from "@/components/edit-game-button";
import { SportIconBadge } from "@/components/sport-icon-badge";
import { HomeSearchForm } from "@/components/home-search-form";
import { HeroSlideshow } from "@/components/hero-slideshow";
import { MotionDiv, MotionSection } from "@/components/motion-wrapper";
import {
  RecentResultsStrip,
  type RecentResultItem,
} from "@/components/recent-results-strip";
import {
  UpcomingSchedule,
  type UpcomingGameItem,
} from "@/components/upcoming-schedule";
import type { SportName } from "@/config/school.config";

export const revalidate = 300;

async function getRecentResults(): Promise<RecentResultItem[]> {
  try {
    const rows = await db
      .select({
        gameId: game.id,
        teamId: team.id,
        sport: team.sport,
        gender: team.gender,
        opponent: game.opponent,
        homeAway: game.homeAway,
        date: game.date,
        teamScore: game.teamScore,
        opponentScore: game.opponentScore,
      })
      .from(game)
      .innerJoin(team, eq(game.teamId, team.id))
      .where(
        and(
          isNull(game.deletedAt),
          isNotNull(game.teamScore),
          isNotNull(game.opponentScore),
        ),
      )
      .orderBy(desc(game.date))
      .limit(8);

    return rows.map((r) => ({
      gameId: r.gameId,
      teamId: r.teamId,
      sport: r.sport as SportName,
      gender: r.gender,
      opponent: r.opponent,
      homeAway: r.homeAway,
      date: r.date,
      teamScore: r.teamScore,
      opponentScore: r.opponentScore,
    }));
  } catch (error) {
    console.error("Error fetching recent results:", error);
    return [];
  }
}

async function getUpcomingGames(): Promise<UpcomingGameItem[]> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const rows = await db
      .select({
        gameId: game.id,
        teamId: team.id,
        sport: team.sport,
        gender: team.gender,
        opponent: game.opponent,
        homeAway: game.homeAway,
        date: game.date,
      })
      .from(game)
      .innerJoin(team, eq(game.teamId, team.id))
      .where(
        and(
          isNull(game.deletedAt),
          gte(game.date, today),
          isNull(game.teamScore),
          isNull(game.opponentScore),
        ),
      )
      .orderBy(asc(game.date))
      .limit(6);

    return rows.map((r) => ({
      gameId: r.gameId,
      teamId: r.teamId,
      sport: r.sport as SportName,
      gender: r.gender,
      opponent: r.opponent,
      homeAway: r.homeAway,
      date: r.date,
    }));
  } catch (error) {
    console.error("Error fetching upcoming games:", error);
    return [];
  }
}

export default async function HomePage() {
  const [todaysGames, teams, recentResults, upcomingGames] = await Promise.all([
    getTodaysGames().catch(() => []),
    getAllTeams().catch(() => []),
    getRecentResults(),
    getUpcomingGames(),
  ]);

  const activeSeason = getActiveSeasonForDate();
  const activeTeams = teams
    .filter((t) => t.seasonType === activeSeason)
    .sort((a, b) => {
      const sportCmp = formatSportName(a.sport).localeCompare(
        formatSportName(b.sport),
      );
      if (sportCmp !== 0) return sportCmp;
      return a.gender.localeCompare(b.gender);
    });

  return (
    <main className="space-y-8 pb-10">
      {/* Hero Section */}
      <MotionSection
        delay={0.0}
        className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-12 md:p-10"
      >
        <div className="md:col-span-7">
          <h1 className="athletic-title text-3xl leading-none font-bold text-navy dark:text-slate-100 md:text-5xl">
            {schoolConfig.name}{" "}
            <span className="text-maroon-light">Varsity Athletics</span>
          </h1>
          <p className="mt-4 max-w-md text-sm text-gray-600 dark:text-gray-300 sm:text-base">
            Schedules, final scores, box scores, and season stats for Belmont
            Marauders teams.
          </p>
          <div className="mt-6">
            <HomeSearchForm />
          </div>
        </div>
        <div className="flex justify-center md:col-span-5">
          <HeroSlideshow images={schoolConfig.heroImages} />
        </div>
      </MotionSection>

      {/* Recent Results Strip */}
      <MotionSection delay={0.1}>
        <RecentResultsStrip results={recentResults} />
      </MotionSection>

      {/* Active Season Teams Quick Links */}
      {activeTeams.length > 0 && (
        <MotionSection
          delay={0.15}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3 dark:border-slate-800">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold tracking-wider text-navy uppercase dark:text-slate-100">
              <Shield size={16} className="text-maroon dark:text-maroon-light" />
              Active Teams
            </h2>
            <Link
              href="/teams"
              className="text-xs font-semibold text-maroon hover:underline dark:text-maroon-light"
            >
              All teams and rosters
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {activeTeams.map((t, idx) => (
              <MotionDiv
                key={t.teamId}
                delay={0.02 * Math.min(idx, 10)}
                className="inline-block"
              >
                <Link
                  href={`/team/${t.teamId}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 text-xs font-semibold text-navy transition hover:border-maroon hover:bg-white hover:text-maroon hover:shadow-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-maroon-light dark:hover:bg-slate-800"
                >
                  <SportIconBadge sport={t.sport} gender={t.gender} size="sm" />
                  <span>{formatSportLabel(t.sport, t.gender)}</span>
                </Link>
              </MotionDiv>
            ))}
          </div>
        </MotionSection>
      )}

      {/* Today's Games (if any) */}
      {todaysGames.length > 0 && (
        <MotionSection
          delay={0.2}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-display flex items-center gap-2 text-base font-semibold tracking-wider text-navy uppercase dark:text-slate-100">
            <Calendar size={16} className="text-maroon dark:text-maroon-light" />
            Today&apos;s Games
          </h2>
          <ul className="mt-4 divide-y divide-gray-100 dark:divide-slate-800">
            {todaysGames.map((g) => (
              <li
                key={g.gameId}
                className="flex items-center gap-3 py-3 text-sm"
              >
                <SportIconBadge sport={g.sport} gender={g.gender} size="sm" />
                <Link
                  href={`/team/${g.teamId}`}
                  className="min-w-0 flex-1 hover:underline"
                >
                  <span className="block font-semibold text-navy dark:text-slate-100">
                    {formatSportLabel(g.sport, g.gender)}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">
                    {g.homeAway === "home" ? "vs." : "@"}{" "}
                    {formatOpponentName(g.opponent)} ({g.homeAway})
                  </span>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/box-score/${g.gameId}`}
                    className="font-mono text-xs font-bold tracking-wide text-maroon uppercase hover:underline dark:text-maroon-light"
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
        </MotionSection>
      )}

      {/* Upcoming Schedule Preview */}
      <MotionSection delay={0.25}>
        <UpcomingSchedule games={upcomingGames} />
      </MotionSection>
    </main>
  );
}
