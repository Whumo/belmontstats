import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { recordPageView } from "@/lib/db/traffic";
import type { ViewType } from "@/schema";

// Daily salt rotated by date string so hashes cannot be reverse-mapped across long periods
function getDailySalt(): string {
  const today = new Date().toISOString().slice(0, 10);
  return `belmont-telemetry-salt-${today}`;
}

function hashUserAgentAndIp(userAgent: string, ip: string): string {
  const salt = getDailySalt();
  return createHash("sha256")
    .update(`${userAgent}::${ip}::${salt}`)
    .digest("hex")
    .slice(0, 24);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    let body: {
      path?: string;
      viewType?: ViewType;
      teamId?: string;
      gameId?: string;
    } = {};

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json") || contentType.includes("text/plain")) {
      try {
        const text = await request.text();
        if (text) {
          body = JSON.parse(text);
        }
      } catch {
        // Fallback to empty if parse fails
      }
    }

    const searchParams = request.nextUrl.searchParams;
    const path =
      body.path ||
      searchParams.get("path") ||
      request.headers.get("referer") ||
      "/";

    // Disregard internal admin routes or api telemetry routes
    if (path.startsWith("/admin") || path.startsWith("/api")) {
      return NextResponse.json({ success: true, ignored: true });
    }

    const isCrew =
      body.viewType === "crew" ||
      searchParams.get("viewType") === "crew" ||
      path.startsWith("/entry");

    const viewType: ViewType = isCrew ? "crew" : "fan";

    const forwardedFor = request.headers.get("x-forwarded-for") || "";
    const ip = forwardedFor.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "anonymous";
    const userAgent = request.headers.get("user-agent") || "unknown";

    const userAgentHash = hashUserAgentAndIp(userAgent, ip);

    const result = await recordPageView({
      path,
      viewType,
      userAgentHash,
      teamId: body.teamId || searchParams.get("teamId"),
      gameId: body.gameId || searchParams.get("gameId"),
    });

    return NextResponse.json({ success: true, id: result.id }, { status: 201 });
  } catch (error) {
    console.error("Error recording telemetry page view:", error);
    // Non-blocking telemetry return 200 so clients never throw on beacon
    return NextResponse.json(
      { success: false, error: "Failed to record telemetry" },
      { status: 200 },
    );
  }
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
