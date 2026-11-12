import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { assertNotRateLimited, searchRule } from "@/lib/auth/rate-limit";
import { getClientIpFromHeaders } from "@/lib/http/client-ip";
import { answerSearchQuestion } from "@/lib/ai-search/search";
import { toErrorResponse } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { athlete, game, season, team } from "@/schema";
import { searchAthletesAndGames } from "@/lib/db/search";
import { getAthleteSeasonRollup } from "@/lib/rollup";
import { computeTeamRecord, formatSportLabel } from "@/lib/game/labels";
import type { SportName, Gender } from "@/config/school.config";
import type {
  AIOverviewEntityCard,
  AthleteEntityCard,
  TeamEntityCard,
  GameEntityCard,
  SearchResponse,
} from "@/lib/ai-search/types";

function parseBody(body: unknown): {
  question: string;
  conversationId?: string | null;
  history?: Array<{ question: string; answer: string }>;
} | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const { question, conversationId, history } = body as Record<string, unknown>;
  if (typeof question !== "string" || question.trim().length === 0) {
    return null;
  }
  return {
    question: question.trim(),
    conversationId: typeof conversationId === "string" ? conversationId : null,
    history: Array.isArray(history)
      ? (history as Array<{ question: string; answer: string }>)
      : undefined,
  };
}

async function fetchAthleteCard(athleteId: string): Promise<AthleteEntityCard | null> {
  const [row] = await db
    .select({
      id: athlete.id,
      firstName: athlete.firstName,
      lastName: athlete.lastName,
      grade: athlete.grade,
    })
    .from(athlete)
    .where(eq(athlete.id, athleteId));

  if (!row) return null;

  let sportLabel: string | undefined;
  let statHighlight = row.grade ? `Grade ${row.grade}` : "Varsity Athlete";

  try {
    const rollup = await getAthleteSeasonRollup(athleteId);
    if (rollup && rollup.teams.length > 0) {
      const primaryTeam = rollup.teams[0];
      if (primaryTeam) {
        sportLabel = formatSportLabel(primaryTeam.sport, primaryTeam.gender);
        if (primaryTeam.summary.kind === "totals") {
          const totals = primaryTeam.summary.totals;
          const parts: string[] = [];
          if (totals.goals !== undefined) parts.push(`${totals.goals} goals`);
          if (totals.assists !== undefined) parts.push(`${totals.assists} assists`);
          if (totals.points !== undefined && parts.length === 0) parts.push(`${totals.points} pts`);
          if (totals.kills !== undefined) parts.push(`${totals.kills} kills`);
          if (totals.saves !== undefined) parts.push(`${totals.saves} saves`);
          if (parts.length > 0) {
            statHighlight = parts.join(" · ");
          } else if (primaryTeam.gamesPlayed > 0) {
            statHighlight = `${primaryTeam.gamesPlayed} games played`;
          }
        } else if (primaryTeam.gamesPlayed > 0) {
          statHighlight = `${primaryTeam.gamesPlayed} games recorded`;
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }

  return {
    kind: "athlete",
    id: row.id,
    name: `${row.firstName} ${row.lastName}`,
    grade: row.grade,
    sportLabel,
    statHighlight,
    url: `/athlete/${row.id}`,
  };
}

async function fetchTeamCard(teamId: string): Promise<TeamEntityCard | null> {
  const [row] = await db
    .select({
      id: team.id,
      sport: team.sport,
      gender: team.gender,
      seasonLabel: season.label,
    })
    .from(team)
    .innerJoin(season, eq(team.seasonId, season.id))
    .where(eq(team.id, teamId));

  if (!row) return null;

  let record: { wins: number; losses: number; ties: number } | null = null;
  let statHighlight = "Varsity Team";

  try {
    const games = await db
      .select({
        teamScore: game.teamScore,
        opponentScore: game.opponentScore,
      })
      .from(game)
      .where(and(eq(game.teamId, teamId), isNull(game.deletedAt)));

    record = computeTeamRecord(games);
    statHighlight = `Record: ${record.wins}-${record.losses}${record.ties > 0 ? `-${record.ties}` : ""}`;
  } catch {
    // Non-fatal fallback
  }

  return {
    kind: "team",
    id: row.id,
    name: `${formatSportLabel(row.sport as SportName, row.gender as Gender)}`,
    sport: row.sport,
    gender: row.gender,
    seasonLabel: row.seasonLabel,
    record,
    statHighlight,
    url: `/team/${row.id}`,
  };
}

async function fetchGameCard(gameId: string): Promise<GameEntityCard | null> {
  const [row] = await db
    .select({
      id: game.id,
      opponent: game.opponent,
      date: game.date,
      eventName: game.eventName,
      status: game.gameStatus,
      teamScore: game.teamScore,
      opponentScore: game.opponentScore,
    })
    .from(game)
    .where(and(eq(game.id, gameId), isNull(game.deletedAt)));

  if (!row) return null;

  let statHighlight = row.status === "final_score_only" || row.status === "stats_synced" || row.status === "stats_submitted" ? "Final" : "Scheduled";
  if (row.teamScore !== null && row.opponentScore !== null) {
    const outcome =
      row.teamScore > row.opponentScore
        ? "W"
        : row.teamScore < row.opponentScore
          ? "L"
          : "T";
    statHighlight = `${outcome} ${row.teamScore}-${row.opponentScore}`;
  }

  return {
    kind: "game",
    id: row.id,
    opponent: row.opponent,
    date: row.date,
    eventName: row.eventName,
    status: row.status,
    score: { teamScore: row.teamScore, opponentScore: row.opponentScore },
    statHighlight,
    url: `/box-score/${row.id}`,
  };
}

async function enrichEntityCards(
  sourceUrl: string | null,
  question: string,
): Promise<AIOverviewEntityCard[]> {
  const cards: AIOverviewEntityCard[] = [];
  const seenIds = new Set<string>();

  // 1. Enrich from validated sourceUrl if present
  if (sourceUrl) {
    const match = sourceUrl.match(/^\/(athlete|team|box-score)\/([0-9a-f-]{36})$/);
    if (match) {
      const [, kind, id] = match;
      if (id) {
        try {
          if (kind === "athlete") {
            const card = await fetchAthleteCard(id);
            if (card) {
              cards.push(card);
              seenIds.add(id);
            }
          } else if (kind === "team") {
            const card = await fetchTeamCard(id);
            if (card) {
              cards.push(card);
              seenIds.add(id);
            }
          } else if (kind === "box-score") {
            const card = await fetchGameCard(id);
            if (card) {
              cards.push(card);
              seenIds.add(id);
            }
          }
        } catch {
          // ignore lookup error
        }
      }
    }
  }

  // 2. Also search for entities mentioned in question (up to 3 total cards)
  try {
    const searchMatches = await searchAthletesAndGames(question);
    for (const match of searchMatches) {
      if (cards.length >= 3) break;
      if (seenIds.has(match.id)) continue;

      if (match.kind === "athlete") {
        const card = await fetchAthleteCard(match.id);
        if (card) {
          cards.push(card);
          seenIds.add(match.id);
        }
      } else if (match.kind === "team") {
        const card = await fetchTeamCard(match.id);
        if (card) {
          cards.push(card);
          seenIds.add(match.id);
        }
      } else if (match.kind === "game") {
        const card = await fetchGameCard(match.id);
        if (card) {
          cards.push(card);
          seenIds.add(match.id);
        }
      }
    }
  } catch {
    // Ignore fallback search error
  }

  return cards;
}

function generateFollowUpChips(
  question: string,
  entities: AIOverviewEntityCard[],
): string[] {
  const chips: string[] = [];
  const lowerQ = question.toLowerCase();

  const athleteCard = entities.find((e): e is AthleteEntityCard => e.kind === "athlete");
  const teamCard = entities.find((e): e is TeamEntityCard => e.kind === "team");
  const gameCard = entities.find((e): e is GameEntityCard => e.kind === "game");

  if (athleteCard) {
    chips.push("What was their previous match?");
    chips.push("Who scored the most goals?");
    chips.push("Next upcoming game?");
  } else if (teamCard) {
    chips.push("Who scored the most goals?");
    chips.push("What was their previous match?");
    chips.push("Next upcoming game?");
  } else if (gameCard) {
    chips.push("Who scored in this game?");
    chips.push("What was their previous match?");
    chips.push("What is the team's overall record?");
  } else if (lowerQ.includes("goal") || lowerQ.includes("score") || lowerQ.includes("point")) {
    chips.push("Who scored the most goals?");
    chips.push("What was their previous match?");
    chips.push("Next upcoming game?");
  } else {
    chips.push("What was their previous match?");
    chips.push("Who scored the most goals?");
    chips.push("Next upcoming game?");
  }

  return Array.from(new Set(chips)).slice(0, 3);
}

/**
 * Conversational Google AI Overview Search API handler:
 * - Rate limits by IP address
 * - Retains multi-turn conversation context
 * - Calls AI search engine
 * - Enriches linked entity cards (athletes, teams, box scores)
 * - Returns synthesized overview and suggested follow-up chips
 */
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

    // Multi-turn context incorporation
    let promptQuery = body.question;
    if (body.history && body.history.length > 0) {
      const turns = body.history
        .slice(-3)
        .map((h) => `User: ${h.question}\nAssistant: ${h.answer}`)
        .join("\n\n");
      promptQuery = `[Conversation context:]\n${turns}\n\n[Current follow-up question:]\n${body.question}`;
    }

    const result = await answerSearchQuestion(promptQuery);

    // Hydrate linked entity cards safely
    let entities: AIOverviewEntityCard[] = [];
    try {
      entities = await enrichEntityCards(result.sourceUrl, body.question);
    } catch {
      entities = [];
    }

    // Contextual follow-up suggestions
    const followUpChips = generateFollowUpChips(body.question, entities);

    const conversationId = body.conversationId || crypto.randomUUID();

    const response: SearchResponse = {
      answer: result.answer,
      overview: result.answer,
      sourceUrl: result.sourceUrl,
      entities,
      followUpChips,
      conversationId,
    };

    return NextResponse.json(response);
  } catch (error) {
    const { status, body: errorBody } = toErrorResponse(error);
    return NextResponse.json(errorBody, { status });
  }
}
