import { notFound } from "next/navigation";
import { getBoxScoreMeta, getBoxScoreStats } from "@/lib/db/box-score-read";
import type { StatShape } from "@/config/school.config";
import { formatSportLabel, formatStatusLabel } from "@/lib/game/labels";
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
    <main>
      <h1>
        {formatSportLabel(meta.sport, meta.gender)} vs. {meta.opponent}
      </h1>
      <p>
        {meta.date} ({meta.homeAway})
      </p>
      <p>{formatStatusLabel(meta.status)}</p>

      {meta.status === "scheduled" && (
        <p>This game hasn&apos;t been played yet.</p>
      )}
      {meta.status === "awaiting_stats" && (
        <p>
          The stats crew hasn&apos;t submitted this game&apos;s box score yet —
          check back soon.
        </p>
      )}
      {(meta.status === "stats_submitted" || meta.status === "corrected") && (
        <>
          <BoxScoreStatsSection shape={meta.shape} gameId={gameId} />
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
