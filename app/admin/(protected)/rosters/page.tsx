import Link from "next/link";
import { getAllTeams, type SeasonType } from "@/lib/db/public-reads";
import { getTeamRosterForAdmin } from "@/lib/db/roster-admin";
import { formatSportLabel } from "@/lib/game/labels";
import { AddRosterEntryForm } from "./add-roster-entry-form";
import { RosterEntryRow } from "./roster-entry-row";

export const dynamic = "force-dynamic";

const SEASON_HEADINGS: Record<SeasonType, string> = {
  fall: "Fall",
  winter: "Winter",
  spring: "Spring",
};

/**
 * Admin roster entry (T021, FR-007, FR-041): team picker + one-at-a-time
 * add-athlete form + edit/remove per existing entry. Bulk paste, search/
 * reuse, season/team creation, and the completion dashboard are US7
 * additions (Phase 5) to this same route.
 */
export default async function RostersPage({
  searchParams,
}: {
  searchParams: Promise<{ teamId?: string }>;
}) {
  const { teamId } = await searchParams;
  const teams = await getAllTeams();
  const selectedTeam = teamId ? teams.find((t) => t.teamId === teamId) : null;
  const roster = selectedTeam ? await getTeamRosterForAdmin(selectedTeam.teamId) : [];

  return (
    <>
      <h1 className="athletic-title text-2xl font-bold text-navy">Rosters</h1>

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="font-display text-sm font-semibold tracking-wider text-navy uppercase">
          Choose a team
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {teams.map((t) => (
            <li key={t.teamId}>
              <Link
                href={`/admin/rosters?teamId=${t.teamId}`}
                className={`font-display inline-block rounded-full px-3 py-1.5 text-xs font-semibold tracking-wide uppercase transition ${
                  t.teamId === teamId
                    ? "bg-maroon text-white"
                    : "bg-surface-muted text-navy hover:bg-gray-200"
                }`}
              >
                {formatSportLabel(t.sport, t.gender)} ({SEASON_HEADINGS[t.seasonType]})
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {selectedTeam && (
        <>
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-sm font-semibold tracking-wider text-navy uppercase">
              Add an athlete — {formatSportLabel(selectedTeam.sport, selectedTeam.gender)}
            </h2>
            <div className="mt-3">
              <AddRosterEntryForm teamId={selectedTeam.teamId} />
            </div>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-sm font-semibold tracking-wider text-navy uppercase">
              Current roster ({roster.length})
            </h2>
            {roster.length === 0 ? (
              <p className="mt-3 text-gray-500">No athletes added yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {roster.map((entry) => (
                  <RosterEntryRow
                    key={entry.athleteId}
                    teamId={selectedTeam.teamId}
                    entry={entry}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
