import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isValidSessionValue,
} from "@/lib/auth/admin-session";
import { resolvePendingAthlete } from "@/lib/db/backfill-review";
import { getClientIpFromHeaders } from "@/lib/http/client-ip";
import { InvalidAdminSecretError, toErrorResponse } from "@/lib/errors";

interface ResolveBody {
  teamId: string;
  athleteName: string;
  action: "create" | "ignore";
  grade?: number;
}

function parseBody(body: unknown): ResolveBody | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { teamId, athleteName, action, grade } = body as Record<
    string,
    unknown
  >;
  if (
    typeof teamId !== "string" ||
    typeof athleteName !== "string" ||
    (action !== "create" && action !== "ignore") ||
    (grade !== undefined && typeof grade !== "number")
  ) {
    return null;
  }
  return { teamId, athleteName, action, grade };
}

/** Thin per ARCH-001 — POST /api/admin/backfill-review/resolve, one (team, athlete name) group per call. */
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
    const result = await resolvePendingAthlete({
      ...parsed,
      ipAddress: getClientIpFromHeaders(request.headers),
    });
    return NextResponse.json(result);
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
