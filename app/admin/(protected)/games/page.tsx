import { getAdminGamesList, type AdminGameRow } from "@/lib/db/admin-games";
import { getAllTeams } from "@/lib/db/public-reads";
import { formatSportLabel, formatStatusLabel } from "@/lib/game/labels";
import type { GameStatus } from "@/lib/game/effective-status";
import { GameEditPanel } from "./game-edit-panel";
import { PinStatusBadge } from "./pin-status-badge";
import { NewGameButton } from "./new-game-button";

// Extended 4 → 7 values (FR-042, contracts/stat-sync.md's 3-call-site
// list) — every game_status value gets its own admin section.
const STATUS_ORDER: GameStatus[] = [
  "awaiting_stats",
  "no_data_available",
  "scheduled",
  "stats_submitted",
  "stats_synced",
  "corrected",
  "final_score_only",
];

function groupByStatus(
  games: AdminGameRow[],
): Record<GameStatus, AdminGameRow[]> {
  const groups: Record<GameStatus, AdminGameRow[]> = {
    scheduled: [],
    awaiting_stats: [],
    stats_submitted: [],
    corrected: [],
    final_score_only: [],
    no_data_available: [],
    stats_synced: [],
  };
  for (const g of games) {
    groups[g.gameStatus].push(g);
  }
  return groups;
}

export const dynamic = "force-dynamic";

export default async function AdminGamesPage() {
  const [games, teams] = await Promise.all([getAdminGamesList(), getAllTeams()]);
  const grouped = groupByStatus(games);
  const teamOptions = teams.map((t) => ({
    teamId: t.teamId,
    label: `${formatSportLabel(t.sport, t.gender)} (${t.seasonLabel})`,
  }));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="athletic-title text-2xl font-bold text-navy">Games</h1>
        <NewGameButton teams={teamOptions} />
      </div>
      {STATUS_ORDER.map((status) => (
        <section
          key={status}
          className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
        >
          <h2 className="font-display text-base font-semibold tracking-wider text-navy uppercase">
            {formatStatusLabel(status)}
          </h2>
          {grouped[status].length === 0 ? (
            <p className="mt-3 text-gray-500">None.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100">
              {grouped[status].map((g) => (
                <li
                  key={g.gameId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <span className="text-sm font-semibold text-navy">
                    {g.team} vs {g.opponent} ({g.date})
                  </span>
                  <div className="flex items-center gap-2">
                    <PinStatusBadge status={g.pinStatus} />
                    <GameEditPanel game={g} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}
