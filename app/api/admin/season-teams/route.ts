import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isValidSessionValue,
} from "@/lib/auth/admin-session";
import { createSeasonTeam } from "@/lib/db/season-team-admin";
import { InvalidAdminSecretError, toErrorResponse } from "@/lib/errors";

interface CreateSeasonTeamBody {
  sport: string;
  gender: string;
  seasonLabel: string;
  seasonType: "fall" | "winter" | "spring";
  startDate: string;
  endDate: string;
}

function parseBody(body: unknown): CreateSeasonTeamBody | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { sport, gender, seasonLabel, seasonType, startDate, endDate } =
    body as Record<string, unknown>;
  if (
    typeof sport !== "string" ||
    typeof gender !== "string" ||
    typeof seasonLabel !== "string" ||
    (seasonType !== "fall" && seasonType !== "winter" && seasonType !== "spring") ||
    typeof startDate !== "string" ||
    typeof endDate !== "string"
  ) {
    return null;
  }
  return { sport, gender, seasonLabel, seasonType, startDate, endDate };
}

/** Thin per ARCH-001 (contracts/roster-admin.md `POST /api/admin/season-teams`). */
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
    const result = await createSeasonTeam(parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
