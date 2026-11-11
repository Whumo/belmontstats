import { NextRequest, NextResponse } from "next/server";
import { assertValidPin } from "@/lib/auth/pin";
import { submitBoxScore } from "@/lib/db/box-score";
import { getClientIpFromHeaders } from "@/lib/http/client-ip";
import { toErrorResponse } from "@/lib/errors";
import { invalidateSummaryCache } from "@/lib/ai-search/cache";

interface EntryRequestBody {
  pin: string;
  contributorName: string;
  stats: { athleteId: string; statFields: unknown }[];
}

function parseBody(body: unknown): EntryRequestBody | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { pin, contributorName, stats } = body as Record<string, unknown>;
  if (
    typeof pin !== "string" ||
    typeof contributorName !== "string" ||
    contributorName.trim().length === 0 ||
    !Array.isArray(stats)
  ) {
    return null;
  }
  return { pin, contributorName, stats: stats as EntryRequestBody["stats"] };
}

/** Thin per ARCH-001: parse input, call services, return response. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> },
): Promise<NextResponse> {
  const { gameId } = await params;
  const body = parseBody(await request.json().catch(() => null));
  if (!body) {
    return NextResponse.json(
      { error: "BadRequest", message: "Malformed request body" },
      { status: 400 },
    );
  }

  try {
    await assertValidPin(gameId, body.pin);
    const result = await submitBoxScore({
      gameId,
      contributorName: body.contributorName,
      stats: body.stats,
      ipAddress: getClientIpFromHeaders(request.headers),
    });
    // 003-v3-roadmap/search-architecture FR-008: crew stat submission is
    // one of the two write paths the cached fallback summary must stay
    // fresh against (the other is lib/scraper/stat-sync.ts).
    await invalidateSummaryCache();
    return NextResponse.json(result);
  } catch (error) {
    const { status, body: errorBody } = toErrorResponse(error);
    return NextResponse.json(errorBody, { status });
  }
}
