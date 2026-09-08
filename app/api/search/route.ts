import { NextRequest, NextResponse } from "next/server";
import { assertNotRateLimited, searchRule } from "@/lib/auth/rate-limit";
import { getClientIpFromHeaders } from "@/lib/http/client-ip";
import { answerSearchQuestion } from "@/lib/ai-search/search";
import { toErrorResponse } from "@/lib/errors";

function parseBody(body: unknown): { question: string } | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { question } = body as Record<string, unknown>;
  if (typeof question !== "string" || question.trim().length === 0) {
    return null;
  }
  return { question };
}

/** Thin per ARCH-001: rate limit, parse input, call the service, return response. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = parseBody(await request.json().catch(() => null));
  if (!body) {
    return NextResponse.json(
      { error: "BadRequest", message: "Malformed request body" },
      { status: 400 },
    );
  }

  try {
    const ip = getClientIpFromHeaders(request.headers);
    await assertNotRateLimited("search", ip, searchRule);
    const result = await answerSearchQuestion(body.question);
    return NextResponse.json(result);
  } catch (error) {
    const { status, body: errorBody } = toErrorResponse(error);
    return NextResponse.json(errorBody, { status });
  }
}
