import { NextRequest, NextResponse } from "next/server";
import { constantTimeEqual } from "@/lib/auth/hash";
import { runSync } from "@/lib/scraper/run-sync";

/** T063 (US8, FR-029): weekly MileSplit sync — same CRON_SECRET pattern as /api/cron/sync-schedule. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (!process.env.CRON_SECRET || !constantTimeEqual(authHeader, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runSync("milesplit");
    return NextResponse.json({ ok: true, ...result });
  } catch {
    // See sync-swimcloud/route.ts's comment — runSync already logs the failure.
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
