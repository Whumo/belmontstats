import Link from "next/link";
import { notFound } from "next/navigation";
import { getTeamSchedule } from "@/lib/db/public-reads";
import { formatSportLabel, formatStatusLabel } from "@/lib/game/labels";

export const revalidate = 300;

export default async function TeamPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const data = await getTeamSchedule(teamId);
  if (!data) {
    notFound();
  }

  return (
    <main>
      <h1>{formatSportLabel(data.sport, data.gender)}</h1>

      <h2>Schedule</h2>
      {data.games.length === 0 ? (
        <p>No games scheduled yet.</p>
      ) : (
        <ul>
          {data.games.map((g) => (
            <li key={g.gameId}>
              <Link href={`/box-score/${g.gameId}`}>
                {g.date} vs. {g.opponent} ({g.homeAway})
              </Link>{" "}
              — {formatStatusLabel(g.status)}
            </li>
          ))}
        </ul>
      )}

      <h2>Roster</h2>
      {data.roster.length === 0 ? (
        <p>No roster entered yet.</p>
      ) : (
        <ul>
          {data.roster.map((a) => (
            <li key={a.id}>
              <Link href={`/athlete/${a.id}`}>
                {a.firstName} {a.lastName}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
