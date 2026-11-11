import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isValidSessionValue,
} from "@/lib/auth/admin-session";
import { createGame } from "@/lib/db/admin-games";
import { getClientIpFromHeaders } from "@/lib/http/client-ip";
import { InvalidAdminSecretError, toErrorResponse } from "@/lib/errors";

interface CreateGameBody {
  teamId: string;
  opponent: string;
  date: string;
  homeAway: "home" | "away";
}

function parseBody(body: unknown): CreateGameBody | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { teamId, opponent, date, homeAway } = body as Record<string, unknown>;
  if (
    typeof teamId !== "string" ||
    typeof opponent !== "string" ||
    typeof date !== "string" ||
    (homeAway !== "home" && homeAway !== "away")
  ) {
    return null;
  }
  return { teamId, opponent, date, homeAway };
}

/** Thin per ARCH-001 (contracts/new-game.md `POST /api/admin/games`). */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const sessionValue = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!isValidSessionValue(sessionValue)) {
    const { status, body } = toErrorResponse(new InvalidAdminSecretError());
    return NextResponse.json(body, { status });
  }

  const parsed = parseBody(await request.json().catch(() => null));
  if (!parsed) {
    return NextResponse.json(
      { error: "BadRequest", message: "Malformed request body" },
      { status: 400 },
    );
  }

  try {
    const result = await createGame({
      ...parsed,
      ipAddress: getClientIpFromHeaders(request.headers),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
