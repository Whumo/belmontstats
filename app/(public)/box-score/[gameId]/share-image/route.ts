import { getBoxScoreMeta, getBoxScoreStats } from "@/lib/db/box-score-read";
import { renderShareCard } from "@/lib/share-card";

/** Thin per ARCH-001: fetch the same box-score data the page shows, render it, return the image. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ gameId: string }> },
): Promise<Response> {
  const { gameId } = await params;
  const meta = await getBoxScoreMeta(gameId);
  if (!meta) {
    return new Response(null, { status: 404 });
  }

  try {
    const stats = await getBoxScoreStats(meta.shape, gameId);
    return renderShareCard(meta, stats);
  } catch {
    return new Response(null, { status: 500 });
  }
}
