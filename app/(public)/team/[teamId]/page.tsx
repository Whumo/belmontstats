import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, ClipboardList } from "lucide-react";
import { getTeamSchedule } from "@/lib/db/public-reads";
import { formatSportLabel } from "@/lib/game/labels";
import { Avatar } from "@/components/avatar";
import { StatusPill } from "@/components/status-pill";
import { EditGameButton } from "@/components/edit-game-button";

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
    <main className="space-y-6">
      <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
        {formatSportLabel(data.sport, data.gender)}
      </h1>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="font-display flex items-center gap-2 text-base font-semibold tracking-wider text-navy uppercase">
          <Calendar size={16} className="text-maroon" />
          Schedule
        </h2>
        {data.games.length === 0 ? (
          <p className="mt-4 text-gray-500">No games scheduled yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-gray-100">
            {data.games.map((g) => (
              <li
                key={g.gameId}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <Link
                  href={`/box-score/${g.gameId}`}
                  className="font-semibold text-navy hover:underline"
                >
                  {g.date} vs. {g.opponent} ({g.homeAway})
                  {g.teamScore !== null && g.opponentScore !== null && (
                    <span className="text-gray-500">
                      {" "}
                      — {g.teamScore}-{g.opponentScore}
                    </span>
                  )}
                </Link>
                <div className="flex items-center gap-2">
                  <StatusPill status={g.status} />
                  <EditGameButton
                    gameId={g.gameId}
                    status={g.status}
                    sport={data.sport}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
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
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
