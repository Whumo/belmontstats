import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/client";
import { athlete } from "@/schema";
import { getAthleteSeasonRollup } from "@/lib/rollup";
import { computeGrade } from "@/lib/athlete/grade";
import { formatSportLabel } from "@/lib/game/labels";
import { Avatar } from "@/components/avatar";
import { SportIconBadge } from "@/components/sport-icon-badge";
import { SeasonSummary } from "../season-summary";

export const revalidate = 300;

/**
 * 003-v3-roadmap/design-overhaul User Story 3: all-time stats across
 * every season and sport the athlete has played, on one page. Reuses
 * `getAthleteSeasonRollup()` (lib/rollup) as-is — it already merges a
 * multi-sport athlete's stats via `roster_entry` with no season filter,
 * so this page is substantially a display layer, not new aggregation
 * (per the source CEO review's own grounding, verified against source).
 */
export default async function AthleteCareerPage({
  params,
}: {
  params: Promise<{ athleteId: string }>;
}) {
  const { athleteId } = await params;
  const rollup = await getAthleteSeasonRollup(athleteId);
  if (!rollup) {
    notFound();
  }

  const [athleteRow] = await db
    .select({ classYear: athlete.classYear, grade: athlete.grade })
    .from(athlete)
    .where(eq(athlete.id, athleteId));
  const computed = athleteRow ? computeGrade(athleteRow.classYear, new Date()) : null;
  const classLabel =
    computed?.kind === "alumni"
      ? "Alumnus"
      : computed?.kind === "grade"
        ? `Grade ${computed.value}`
        : athleteRow?.grade !== null && athleteRow?.grade !== undefined
          ? `Grade ${athleteRow.grade}`
          : null;

  return (
    <main className="space-y-6">
      <section className="flex flex-col items-start gap-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm md:flex-row md:items-center">
        <Avatar size={96} className="shrink-0" />
        <div>
          <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
            {rollup.firstName} {rollup.lastName}
          </h1>
          <p className="mt-1 text-sm text-gray-500">Career Profile</p>
          {classLabel && (
            <p className="mt-1 font-mono text-sm font-bold text-maroon">
              {classLabel}
            </p>
          )}
        </div>
      </section>

      {rollup.teams.length === 0 ? (
        <p className="text-gray-500">Not on a roster yet.</p>
      ) : (
        rollup.teams.map((t) => (
          <section
            key={t.teamId}
            className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <h2 className="font-display flex items-center gap-2.5 text-lg font-semibold tracking-wider text-navy uppercase">
              <SportIconBadge sport={t.sport} gender={t.gender} size="sm" />
              {formatSportLabel(t.sport, t.gender)}
            </h2>
            <p className="mt-1 font-mono text-xs font-bold text-maroon">
              {t.gamesRecorded} of {t.gamesPlayed} games recorded
            </p>
            {t.gamesRecorded === 0 ? (
              <p className="mt-3 text-gray-500">No statistics recorded yet.</p>
            ) : (
              <div className="mt-4">
                <SeasonSummary summary={t.summary} />
              </div>
            )}
          </section>
        ))
      )}
    </main>
  );
}
