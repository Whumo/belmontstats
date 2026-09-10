import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isValidSessionValue,
} from "@/lib/auth/admin-session";
import { runSync } from "@/lib/scraper/run-sync";
import { InvalidAdminSecretError, toErrorResponse } from "@/lib/errors";
import type { SyncSource } from "@/lib/scraper/types";

type Params = { params: Promise<{ source: string }> };

function isSyncSource(value: string): value is SyncSource {
  return value === "swimcloud" || value === "milesplit";
}

/** Thin per ARCH-001 (contracts/sync-status.md `POST /api/admin/sync/[source]`, manual trigger). */
export async function POST(
  request: NextRequest,
  { params }: Params,
): Promise<NextResponse> {
  const sessionValue = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!isValidSessionValue(sessionValue)) {
    const { status, body } = toErrorResponse(new InvalidAdminSecretError());
    return NextResponse.json(body, { status });
  }

  const { source } = await params;
  if (!isSyncSource(source)) {
    return NextResponse.json(
      { error: "BadRequest", message: "Unknown sync source" },
      { status: 400 },
    );
  }

  try {
    const result = await runSync(source);
    return NextResponse.json(result);
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
