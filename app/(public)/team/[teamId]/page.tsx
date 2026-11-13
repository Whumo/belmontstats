import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ClipboardList } from "lucide-react";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { season, team } from "@/schema";
import { schoolConfig } from "@/config/school.config";
import {
  getTeamSchedule,
  getTeamSeasonHistory,
  type TeamScheduleGame,
} from "@/lib/db/public-reads";
import {
  computeTeamRecord,
  formatOpponentName,
  formatSportLabel,
  formatTeamRecord,
} from "@/lib/game/labels";
import { Avatar } from "@/components/avatar";
import { SportIconBadge } from "@/components/sport-icon-badge";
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
const MAX_PREVIEW_GAMES = 12;

function buildSchedulePreview(games: TeamScheduleGame[]): TeamScheduleGame[] {
  const nextGame = games.find((g) => g.status === "scheduled");
  const withinWindow = nextGame
    ? games.filter((g) => g.date <= nextGame.date)
    : games;
  return [...withinWindow].sort(byDateDescending).slice(0, MAX_PREVIEW_GAMES);
}

function getTeamHeaderImage(sport: string, gender: string): string {
  if (sport === "soccer" && gender === "boys") {
    return "/images/teams/soccer-boys-header.jpg";
  }
  if (sport === "soccer" && gender === "girls") {
    return "/images/teams/soccer-girls-header.jpg";
  }
  if ((sport === "track" || sport === "outdoor_track") && gender === "boys") {
    return "/images/teams/track-boys-header.jpg";
  }
  if ((sport === "track" || sport === "outdoor_track") && gender === "girls") {
    return "/images/teams/track-girls-header.jpg";
  }
  return "/images/team-banner-placeholder.svg";
}

async function resolveTeamIdBySlug(slug: string): Promise<string | null> {
  const parts = slug.toLowerCase().split("-");
  const gender = parts[parts.length - 1];
  const sport = parts.slice(0, -1).join("_");
  if ((gender === "boys" || gender === "girls") && sport) {
    const rows = await db
      .select({ id: team.id })
      .from(team)
      .innerJoin(season, eq(team.seasonId, season.id))
      .where(and(eq(team.sport, sport), eq(team.gender, gender)))
      .orderBy(desc(season.startDate))
      .limit(1);
    if (rows[0]) {
      return rows[0].id;
    }
  }
  return null;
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
  let effectiveTeamId = seasonTeamId ?? pathTeamId;

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      effectiveTeamId,
    );
  if (!isUuid) {
    const resolved = await resolveTeamIdBySlug(effectiveTeamId);
    if (resolved) {
      effectiveTeamId = resolved;
    }
  }

  const data = await getTeamSchedule(effectiveTeamId);
  if (!data) {
    notFound();
  }

  const history = await getTeamSeasonHistory(data.sport, data.gender);
  const seasonOptions = history.map((h) => ({
    teamId: h.teamId,
    seasonLabel: h.seasonLabel,
  }));
  const currentSeason = history.find((h) => h.teamId === effectiveTeamId);
  const record = computeTeamRecord(data.games);
  const recordLabel = formatTeamRecord(record);

  const highlight = mostRecentOrNext(data.games);
  const previewGames = buildSchedulePreview(data.games);
  const allGamesDescending = [...data.games].sort(byDateDescending);
  const headerBgImage = getTeamHeaderImage(data.sport, data.gender);

  return (
    <main className="space-y-6">
      {/* Team review banner: name, gender-tinted sport icon, real or placeholder background image, and season record. */}
      <header
        aria-label="Team review"
        className="relative min-h-[360px] md:min-h-[400px] flex flex-col justify-end overflow-hidden rounded-3xl bg-navy text-white shadow-md"
      >
        <div
          aria-hidden="true"
          className="absolute -inset-1 bg-cover bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: `url('${headerBgImage}')`,
            backgroundPosition: "center 15%",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -inset-2 bg-gradient-to-t from-navy/95 via-navy/75 to-maroon/55 sm:bg-gradient-to-r sm:from-navy/92 sm:via-navy/78 sm:to-maroon/62 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
          <div className="flex min-w-0 items-center gap-4">
            <SportIconBadge
              sport={data.sport}
              gender={data.gender}
              size="lg"
              className="shadow-sm"
            />
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold tracking-widest text-amber uppercase">
                {schoolConfig.name} {schoolConfig.mascot}
                {currentSeason ? ` · ${currentSeason.seasonLabel}` : ""}
              </p>
              <h1 className="athletic-title mt-1 text-2xl font-bold text-white md:text-3xl">
                {formatSportLabel(data.sport, data.gender)}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-xs">
              <span className="block font-mono text-[10px] font-semibold tracking-widest text-gray-200 uppercase">
                Record
              </span>
              <span className="font-mono text-2xl font-bold text-white">
                {recordLabel}
              </span>
            </div>
            {seasonOptions.length > 1 && (
              <SeasonSelect
                options={seasonOptions}
                currentTeamId={effectiveTeamId}
              />
            )}
          </div>
        </div>
      </header>

      {/* FR-001: most recent result or next game, above the fold, no scrolling needed. */}
      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        {highlight ? (
          <Link
            href={`/box-score/${highlight.gameId}`}
            className="flex items-center justify-between gap-3 text-sm hover:underline"
          >
            <span className="font-semibold text-navy">
              vs. {formatOpponentName(highlight.opponent)} ({highlight.homeAway}
              )
            </span>
            {highlight.teamScore !== null &&
            highlight.opponentScore !== null ? (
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
