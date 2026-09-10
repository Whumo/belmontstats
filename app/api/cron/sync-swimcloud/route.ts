import { NextRequest, NextResponse } from "next/server";
import { constantTimeEqual } from "@/lib/auth/hash";
import { runSync } from "@/lib/scraper/run-sync";

/** T063 (US8, FR-029): weekly SwimCloud sync — same CRON_SECRET pattern as /api/cron/sync-schedule. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (!process.env.CRON_SECRET || !constantTimeEqual(authHeader, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runSync("swimcloud");
    return NextResponse.json({ ok: true, ...result });
  } catch {
    // A cron-triggered failure (lock already held, source unreachable) is
    // already alerted via runSync's own ERROR-level log line — nothing
    // further to surface to a caller that isn't watching the response
    // (Vercel Cron doesn't read the body).
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
