import { notFound } from "next/navigation";
import { getBoxScoreMeta, getBoxScoreStats } from "@/lib/db/box-score-read";
import type { StatShape } from "@/config/school.config";
import { formatOpponentName, formatSportLabel } from "@/lib/game/labels";
import { StatusPill } from "@/components/status-pill";
import { EditGameButton } from "@/components/edit-game-button";
import { SportIconBadge } from "@/components/sport-icon-badge";
import { BoxScoreTable } from "./box-score-table";

export const revalidate = 300;

export default async function BoxScorePage({
  params,
}: {
  params: Promise<{ gameId: string }>;
}) {
  const { gameId } = await params;
  const meta = await getBoxScoreMeta(gameId);
  if (!meta) {
    notFound();
  }

  return (
    <main className="space-y-6">
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <SportIconBadge
              sport={meta.sport}
              gender={meta.gender}
              className="mt-0.5"
            />
            <div>
              <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
                {formatSportLabel(meta.sport, meta.gender)} vs.{" "}
                {formatOpponentName(meta.opponent)}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                {meta.date} ({meta.homeAway})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill status={meta.status} />
            <EditGameButton
              gameId={gameId}
              status={meta.status}
              sport={meta.sport}
            />
          </div>
        </div>

        {meta.status === "scheduled" && (
          <p className="mt-4 text-gray-500">
            This game hasn&apos;t been played yet.
          </p>
        )}
        {meta.status === "awaiting_stats" && (
          <p className="mt-4 text-gray-500">
            The stats crew hasn&apos;t submitted this game&apos;s box score yet.
            Check back soon.
          </p>
        )}
        {meta.status === "final_score_only" && (
          <>
            {meta.teamScore !== null && meta.opponentScore !== null && (
              <p className="mt-4 text-3xl font-bold text-navy">
                {meta.teamScore} - {meta.opponentScore}
              </p>
            )}
            <p className="mt-2 text-gray-500">
              No individual athlete stats are recorded for this game (final score only).
            </p>
          </>
        )}
        {meta.status === "no_data_available" && (
          <p className="mt-4 text-gray-500">
            No results are available for this game yet.
          </p>
        )}
      </section>

      {(meta.status === "stats_submitted" ||
        meta.status === "corrected" ||
        meta.status === "stats_synced") && (
        <>
          {meta.sport === "swimming" ? (
            // FR-037: swim & dive needs both shapes simultaneously for one
            // Team, rendered as two independent sections — not routed
            // through the single-shape-per-sport `meta.shape` lookup every
            // other sport uses (data-model.md gameStatDiving section).
            <>
              <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <h2 className="font-display mb-3 text-sm font-semibold tracking-wider text-navy uppercase">
                  Swimming
                </h2>
                <BoxScoreStatsSection shape="swimming" gameId={gameId} />
              </section>
              <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <h2 className="font-display mb-3 text-sm font-semibold tracking-wider text-navy uppercase">
                  Diving
                </h2>
                <BoxScoreStatsSection shape="diving" gameId={gameId} />
              </section>
            </>
          ) : (
            <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <BoxScoreStatsSection shape={meta.shape} gameId={gameId} />
            </section>
          )}
        </>
      )}
    </main>
  );
}

async function BoxScoreStatsSection({
  shape,
  gameId,
}: {
  shape: StatShape;
  gameId: string;
}) {
  const stats = await getBoxScoreStats(shape, gameId);
  return <BoxScoreTable stats={stats} />;
}
