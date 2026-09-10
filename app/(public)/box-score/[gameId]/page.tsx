import { notFound } from "next/navigation";
import { getBoxScoreMeta, getBoxScoreStats } from "@/lib/db/box-score-read";
import type { StatShape } from "@/config/school.config";
import { formatSportLabel } from "@/lib/game/labels";
import { StatusPill } from "@/components/status-pill";
import { EditGameButton } from "@/components/edit-game-button";
import { BoxScoreTable } from "./box-score-table";
import { ShareCardButton } from "./share-card-button";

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
          <div>
            <h1 className="athletic-title text-2xl font-bold text-navy md:text-3xl">
              {formatSportLabel(meta.sport, meta.gender)} vs. {meta.opponent}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {meta.date} ({meta.homeAway})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill status={meta.status} />
            <EditGameButton gameId={gameId} status={meta.status} />
          </div>
        </div>

        {meta.status === "scheduled" && (
          <p className="mt-4 text-gray-500">
            This game hasn&apos;t been played yet.
          </p>
        )}
        {meta.status === "awaiting_stats" && (
          <p className="mt-4 text-gray-500">
            The stats crew hasn&apos;t submitted this game&apos;s box score yet
            — check back soon.
          </p>
        )}
        {meta.status === "final_score_only" && (
          <p className="mt-4 text-gray-500">
            No per-athlete stats are tracked for this game — final score
            only.
          </p>
        )}
        {meta.status === "no_data_available" && (
          <p className="mt-4 text-gray-500">
            No results are available for this game yet.
          </p>
        )}
      </section>

      {(meta.status === "stats_submitted" || meta.status === "corrected") && (
        <>
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <BoxScoreStatsSection shape={meta.shape} gameId={gameId} />
          </section>
          <ShareCardButton gameId={gameId} />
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
