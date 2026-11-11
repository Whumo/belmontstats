import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { athlete, game, team } from "@/schema";
import { AISearchUnavailableError } from "@/lib/errors";
import { askGemini } from "./gemini";
import { buildFallbackSummary } from "./context";
import { getCachedSummary, setCachedSummary } from "./cache";
import { executeTool, toolDefinitions } from "./tools";

export interface SearchAnswer {
  answer: string;
  sourceUrl: string | null;
}

const SYSTEM_INSTRUCTION = [
  "You answer questions about a single high school's public sports data.",
  "",
  "You have two tools available: getAthleteStats(name) and",
  "getTeamSchedule(name). Call one of them whenever the question mentions",
  "a specific athlete or team by name. If a name matches more than one",
  "real person or team, the tool returns ALL matches — use the question's",
  "own context to figure out which one is meant; never silently guess a",
  "single match when several were returned.",
  "",
  "If the question is general (not about a specific named athlete or",
  "team), you are given a season-summary block instead — answer from",
  "that only.",
  "",
  "Never invent a statistic, game, or athlete that isn't in a tool result",
  "or the season summary. If the question asks about something not",
  "present in either (a sport outside this site's scope, an athlete who",
  "doesn't exist, a stat that was never recorded), say so explicitly",
  "instead of guessing.",
  "",
  "Respond with ONLY a single JSON object of the exact shape",
  '{"answer": string, "sourceUrl": string | null} — no other text, no',
  "markdown fences. sourceUrl should be null unless a tool result",
  "clearly corresponds to one specific page.",
].join("\n");

/** 003-v3-roadmap/search-architecture User Story 2: tool-calling round trip, cached fallback summary. */
export async function answerSearchQuestion(
  question: string,
): Promise<SearchAnswer> {
  let summary = await getCachedSummary();
  if (summary === null) {
    summary = await buildFallbackSummary();
    await setCachedSummary(summary);
  }

  const prompt = `${question}\n\n[If you don't need a tool for this question, here is the season summary:]\n${summary}`;

  const raw = await askGemini(prompt, SYSTEM_INSTRUCTION, {
    definitions: toolDefinitions,
    execute: executeTool,
  });
  return await parseAnswer(raw);
}

const SOURCE_URL_PATTERN = /^\/(athlete|team|box-score)\/([0-9a-f-]{36})$/;

/**
 * Never link to a hallucinated record — the model's sourceUrl claim is
 * checked against the real table before being returned to the visitor.
 * Cheap (one indexed primary-key lookup) since it only runs once per
 * answer, not per candidate the way the old full-context dump's
 * in-memory Set check did.
 */
async function isValidSourceUrl(url: string): Promise<boolean> {
  const match = url.match(SOURCE_URL_PATTERN);
  if (!match) {
    return false;
  }
  const [, kind, id] = match;
  if (kind === "athlete") {
    const [row] = await db.select({ id: athlete.id }).from(athlete).where(eq(athlete.id, id!));
    return row !== undefined;
  }
  if (kind === "team") {
    const [row] = await db.select({ id: team.id }).from(team).where(eq(team.id, id!));
    return row !== undefined;
  }
  const [row] = await db
    .select({ id: game.id })
    .from(game)
    .where(and(eq(game.id, id!), isNull(game.deletedAt)));
  return row !== undefined;
}

/** Models sometimes wrap JSON in a fence despite instructions — strip it defensively. */
function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : raw)!.trim();
}

async function parseAnswer(raw: string): Promise<SearchAnswer> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJson(raw));
  } catch {
    throw new AISearchUnavailableError();
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as { answer?: unknown }).answer !== "string"
  ) {
    throw new AISearchUnavailableError();
  }

  const { answer, sourceUrl } = parsed as {
    answer: string;
    sourceUrl?: unknown;
  };
  const validSourceUrl =
    typeof sourceUrl === "string" && (await isValidSourceUrl(sourceUrl))
      ? sourceUrl
      : null;
  return { answer, sourceUrl: validSourceUrl };
}
