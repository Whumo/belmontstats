import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isValidSessionValue,
} from "@/lib/auth/admin-session";
import { getSyncHealth } from "@/lib/scraper/sync-lock";
import { InvalidAdminSecretError, toErrorResponse } from "@/lib/errors";

/** Thin per ARCH-001 (contracts/sync-status.md `GET /api/admin/sync/status`). */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const sessionValue = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!isValidSessionValue(sessionValue)) {
    const { status, body } = toErrorResponse(new InvalidAdminSecretError());
    return NextResponse.json(body, { status });
  }

  const [swimcloud, milesplit] = await Promise.all([
    getSyncHealth("swimcloud"),
    getSyncHealth("milesplit"),
  ]);

  return NextResponse.json({
    swimcloud: {
      lastSuccessAt: swimcloud.lastSuccessAt?.toISOString() ?? null,
      stale: swimcloud.stale,
    },
    milesplit: {
      lastSuccessAt: milesplit.lastSuccessAt?.toISOString() ?? null,
      stale: milesplit.stale,
    },
  });
}
