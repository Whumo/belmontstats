import { getAdminGamesList, type AdminGameRow } from "@/lib/db/admin-games";
import { formatStatusLabel } from "@/lib/game/labels";
import type { GameStatus } from "@/lib/game/effective-status";
import { RevokePinButton } from "./revoke-pin-button";

const STATUS_ORDER: GameStatus[] = [
  "awaiting_stats",
  "scheduled",
  "stats_submitted",
  "corrected",
];

function groupByStatus(
  games: AdminGameRow[],
): Record<GameStatus, AdminGameRow[]> {
  const groups: Record<GameStatus, AdminGameRow[]> = {
    scheduled: [],
    awaiting_stats: [],
    stats_submitted: [],
    corrected: [],
  };
  for (const g of games) {
    groups[g.gameStatus].push(g);
  }
  return groups;
}

export const dynamic = "force-dynamic";

export default async function AdminGamesPage() {
  const games = await getAdminGamesList();
  const grouped = groupByStatus(games);

  return (
    <main>
      <h1>Games</h1>
      {STATUS_ORDER.map((status) => (
        <section key={status}>
          <h2>{formatStatusLabel(status)}</h2>
          {grouped[status].length === 0 ? (
            <p>None.</p>
          ) : (
            <ul>
              {grouped[status].map((g) => (
                <li key={g.gameId}>
                  {g.team} vs {g.opponent} ({g.date})
                  <RevokePinButton gameId={g.gameId} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
