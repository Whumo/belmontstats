import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ClipboardList } from "lucide-react";
import {
  getTeamSchedule,
  getTeamSeasonHistory,
  type TeamScheduleGame,
} from "@/lib/db/public-reads";
import { formatOpponentName, formatSportLabel } from "@/lib/game/labels";
import { Avatar } from "@/components/avatar";
import { SeasonSelect } from "./season-select";
import { ScheduleSection } from "./schedule-section";

export const revalidate = 300;

function mostRecentOrNext(games: TeamScheduleGame[]) {
  const played = games.filter(
    (g) => g.teamScore !== null && g.opponentScore !== null,
  );
  const mostRecent = played[played.length - 1];
  if (mostRecent) {
    return mostRecent;
  }
  return games.find((g) => g.status === "scheduled") ?? null;
}

function byDateDescending(a: TeamScheduleGame, b: TeamScheduleGame): number {
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

/**
 * design-overhaul follow-up: the schedule preview should read as "what's
 * happening" — the next scheduled game and recent results, most-recent-
 * first — without spoiling the rest of the season's future games. `games`
 * arrives ascending by date (getTeamSchedule's own ordering); the cutoff
 * is the earliest still-`scheduled` (i.e. not yet played) game, so nothing
 * further into the future than that one shows in the preview.
 */
function buildSchedulePreview(games: TeamScheduleGame[]): TeamScheduleGame[] {
  const nextGame = games.find((g) => g.status === "scheduled");
  const withinWindow = nextGame
    ? games.filter((g) => g.date <= nextGame.date)
    : games;
  return [...withinWindow].sort(byDateDescending);
}

export default async function TeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamId: string }>;
  searchParams: Promise<{ season?: string }>;
}) {
  const { teamId: pathTeamId } = await params;
  const { season: seasonTeamId } = await searchParams;
  const effectiveTeamId = seasonTeamId ?? pathTeamId;

  const data = await getTeamSchedule(effectiveTeamId);
  if (!data) {
    notFound();
  }

  const history = await getTeamSeasonHistory(data.sport, data.gender);
  const seasonOptions = history.map((h) => ({
    teamId: h.teamId,
    seasonLabel: h.seasonLabel,
  }));

  const highlight = mostRecentOrNext(data.games);
  const previewGames = buildSchedulePreview(data.games);
  const allGamesDescending = [...data.games].sort(byDateDescending);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
          {formatSportLabel(data.sport, data.gender)}
        </h1>
        {seasonOptions.length > 1 && (
          <SeasonSelect options={seasonOptions} currentTeamId={effectiveTeamId} />
        )}
      </div>

      {/* FR-001: most recent result or next game, above the fold, no scrolling needed. */}
      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        {highlight ? (
          <Link
            href={`/box-score/${highlight.gameId}`}
            className="flex items-center justify-between gap-3 text-sm hover:underline"
          >
            <span className="font-semibold text-navy">
              vs. {formatOpponentName(highlight.opponent)} ({highlight.homeAway})
            </span>
            {highlight.teamScore !== null && highlight.opponentScore !== null ? (
              <span className="font-mono font-bold text-maroon">
                {highlight.teamScore}-{highlight.opponentScore}
              </span>
            ) : (
              <span className="text-gray-500">Upcoming</span>
            )}
          </Link>
        ) : (
          <p className="text-gray-500">No games yet this season.</p>
        )}
      </section>

      {/* FR-006: jump-to-roster link, mobile only. */}
      <a
        href="#roster"
        className="font-display block text-xs font-semibold tracking-widest text-maroon uppercase min-[860px]:hidden"
      >
        Jump to roster ↓
      </a>

      {/* FR-005: real 2-column layout ≥860px (schedule left, roster right); single column below. */}
      <div className="grid grid-cols-1 gap-6 min-[860px]:grid-cols-2">
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="font-display flex items-center gap-2 text-base font-semibold tracking-wider text-navy uppercase">
            <Calendar size={16} className="text-maroon" />
            Schedule
          </h2>
          <ScheduleSection
            previewGames={previewGames}
            allGames={allGamesDescending}
            sport={data.sport}
          />
        </section>

        <section
          id="roster"
          className="scroll-mt-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
        >
          <h2 className="font-display flex items-center gap-2 text-base font-semibold tracking-wider text-navy uppercase">
            <ClipboardList size={16} className="text-maroon" />
            Roster
          </h2>
          {data.roster.length === 0 ? (
            <p className="mt-4 text-gray-500">No roster entered yet.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {data.roster.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/athlete/${a.id}`}
                    className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-gray-50"
                  >
                    <Avatar size={36} />
                    <span className="font-semibold text-navy">
                      {a.firstName} {a.lastName}
                      {a.jerseyNumber !== null && (
                        <span className="ml-1.5 font-mono text-xs text-gray-500">
                          #{a.jerseyNumber}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
