import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isValidSessionValue,
} from "@/lib/auth/admin-session";
import { createRosterEntry } from "@/lib/db/roster-admin";
import { getClientIpFromHeaders } from "@/lib/http/client-ip";
import { InvalidAdminSecretError, toErrorResponse } from "@/lib/errors";

interface CreateRosterBody {
  teamId: string;
  firstName: string;
  lastName: string;
  grade: number;
  reuseAthleteId: string | null;
  jerseyNumber: number | null;
}

function parseBody(body: unknown): CreateRosterBody | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { teamId, firstName, lastName, grade, reuseAthleteId, jerseyNumber } =
    body as Record<string, unknown>;
  if (
    typeof teamId !== "string" ||
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    (reuseAthleteId !== null && typeof reuseAthleteId !== "string") ||
    (jerseyNumber !== undefined &&
      jerseyNumber !== null &&
      typeof jerseyNumber !== "number")
  ) {
    return null;
  }
  return {
    teamId,
    firstName,
    lastName,
    grade: typeof grade === "number" ? grade : Number(grade),
    reuseAthleteId: reuseAthleteId ?? null,
    jerseyNumber: (jerseyNumber as number | null | undefined) ?? null,
  };
}

/** Thin per ARCH-001 (contracts/roster-admin.md `POST /api/admin/rosters`, one-at-a-time create). */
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
    const result = await createRosterEntry({
      ...parsed,
      ipAddress: getClientIpFromHeaders(request.headers),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
