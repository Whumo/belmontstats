import { notFound } from "next/navigation";
import { getAthleteSeasonRollup } from "@/lib/rollup";
import { formatSportLabel } from "@/lib/game/labels";
import { SeasonSummary } from "./season-summary";

export const revalidate = 300;

export default async function AthletePage({
  params,
}: {
  params: Promise<{ athleteId: string }>;
}) {
  const { athleteId } = await params;
  const rollup = await getAthleteSeasonRollup(athleteId);
  if (!rollup) {
    notFound();
  }

  return (
    <main>
      <h1>
        {rollup.firstName} {rollup.lastName}
      </h1>
      <p>
        {rollup.gamesRecorded} of {rollup.gamesPlayed} games recorded this
        season
      </p>

      {rollup.teams.length === 0 ? (
        <p>Not on a roster yet.</p>
      ) : (
        rollup.teams.map((t) => (
          <section key={t.teamId}>
            <h2>{formatSportLabel(t.sport, t.gender)}</h2>
            <p>
              {t.gamesRecorded} of {t.gamesPlayed} games recorded
            </p>
            {t.gamesRecorded === 0 ? (
              <p>No statistics recorded yet.</p>
            ) : (
              <SeasonSummary summary={t.summary} />
            )}
          </section>
        ))
      )}
    </main>
  );
}
