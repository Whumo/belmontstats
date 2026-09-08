import Link from "next/link";
import { Shield } from "lucide-react";
import { getAllTeams } from "@/lib/db/public-reads";
import { formatSportLabel } from "@/lib/game/labels";

export const revalidate = 300;

export default async function TeamsPage() {
  const teams = await getAllTeams();

  return (
    <main className="space-y-6">
      <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
        Teams
      </h1>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        {teams.length === 0 ? (
          <p className="text-gray-500">No teams set up yet.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {teams.map((t) => (
              <li key={t.teamId}>
                <Link
                  href={`/team/${t.teamId}`}
                  className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-gray-50"
                >
                  <Shield size={18} className="shrink-0 text-maroon" />
                  <span className="font-semibold text-navy">
                    {formatSportLabel(t.sport, t.gender)}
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
