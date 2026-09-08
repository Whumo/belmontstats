import Link from "next/link";
import { schoolConfig } from "@/config/school.config";
import { getTodaysGames } from "@/lib/db/public-reads";
import { formatSportLabel, formatStatusLabel } from "@/lib/game/labels";

export const revalidate = 300;

export default async function HomePage() {
  const games = await getTodaysGames();

  return (
    <main>
      <h1>{schoolConfig.fullName} Varsity Sports Hub</h1>
      <h2>Today&apos;s Games</h2>
      {games.length === 0 ? (
        <p>No games today.</p>
      ) : (
        <ul>
          {games.map((g) => (
            <li key={g.gameId}>
              <Link href={`/team/${g.teamId}`}>
                {formatSportLabel(g.sport, g.gender)}
              </Link>{" "}
              vs. {g.opponent} ({g.homeAway}) —{" "}
              <Link href={`/box-score/${g.gameId}`}>
                {formatStatusLabel(g.status)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
