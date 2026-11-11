import { getAlumniBySport, type AlumnusHistory } from "@/lib/db/alumni";
import { formatGenderLabel, formatSportName } from "@/lib/game/labels";
import type { SportName } from "@/config/school.config";

export const revalidate = 300;

/**
 * 003-v3-roadmap/design-overhaul User Story 5 (contracts/new-pages.md):
 * graduated athletes browsable by sport, sub-grouped by the season(s)
 * they played that sport. Pure consumer of class-year-alumni-model's
 * getAlumniBySport() — if that feature hasn't migrated any athletes yet,
 * every sport renders the sparse-state message, which is accurate, not
 * an error.
 */
export default async function AlumniPage() {
  const bySport = await getAlumniBySport();
  const sports = [...bySport.keys()].sort((a, b) =>
    formatSportName(a).localeCompare(formatSportName(b)),
  );

  return (
    <main className="space-y-6">
      <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
        Alumni
      </h1>

      {sports.length === 0 ? (
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <p className="text-gray-500">
            Building the alumni list — check back as more athletes graduate.
          </p>
        </section>
      ) : (
        sports.map((sport) => (
          <SportSection
            key={sport}
            sport={sport}
            alumni={bySport.get(sport)!}
          />
        ))
      )}
    </main>
  );
}

function SportSection({
  sport,
  alumni,
}: {
  sport: SportName;
  alumni: AlumnusHistory[];
}) {
  const bySeasonLabel = new Map<string, AlumnusHistory[]>();
  for (const alum of alumni) {
    const seasonLabels = [
      ...new Set(
        alum.teams.filter((t) => t.sport === sport).map((t) => t.seasonLabel),
      ),
    ];
    for (const label of seasonLabels) {
      const list = bySeasonLabel.get(label) ?? [];
      list.push(alum);
      bySeasonLabel.set(label, list);
    }
  }
  const seasonLabels = [...bySeasonLabel.keys()].sort().reverse();

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <h2 className="font-display text-base font-semibold tracking-wider text-navy uppercase">
        {formatSportName(sport)}
      </h2>
      <div className="mt-3 space-y-4">
        {seasonLabels.map((label) => (
          <div key={label}>
            <h3 className="text-sm font-semibold text-gray-500">{label}</h3>
            <ul className="mt-1 divide-y divide-gray-100">
              {bySeasonLabel.get(label)!.map((alum) => {
                const gender = alum.teams.find(
                  (t) => t.sport === sport,
                )?.gender;
                return (
                  <li
                    key={alum.athleteId}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <span className="text-ink">
                      {alum.firstName} {alum.lastName}
                      {gender ? ` (${formatGenderLabel(gender)})` : ""}
                    </span>
                    <span className="font-mono text-xs text-gray-500">
                      Class of {alum.classYear}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
