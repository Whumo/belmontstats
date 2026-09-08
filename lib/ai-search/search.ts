import { AISearchUnavailableError } from "@/lib/errors";
import { askGemini } from "./gemini";
import { buildSearchContext, type SearchContextEntry } from "./context";

export interface SearchAnswer {
  answer: string;
  sourceUrl: string | null;
}

const SYSTEM_INSTRUCTION = [
  "You answer questions about a single high school's public sports data",
  "using ONLY the numbered records provided in the prompt (team schedules,",
  "box scores, and season rollups). Never invent a statistic, game, or",
  "athlete that isn't in the provided records. If the question asks about",
  "something not present in the records (a sport outside this site's",
  "scope, an athlete who doesn't exist, a stat that was never recorded),",
  "say so explicitly instead of guessing.",
  "",
  "Respond with ONLY a single JSON object of the exact shape",
  '{"answer": string, "sourceUrl": string | null} — no other text, no',
  "markdown fences.",
  'sourceUrl must be copied exactly from one of the records\' "Source:"',
  "lines if a specific record best supports the answer, or null if no",
  "single record applies.",
].join("\n");

/** FR-020-022: answers a visitor's question using only public data (research.md #5 — no RAG). */
export async function answerSearchQuestion(
  question: string,
): Promise<SearchAnswer> {
  const context = await buildSearchContext();
  const prompt = buildPrompt(question, context);
  const raw = await askGemini(prompt, SYSTEM_INSTRUCTION);
  return parseAnswer(raw, context);
}

function buildPrompt(question: string, context: SearchContextEntry[]): string {
  const blocks = context
    .map((entry, i) => `[${i + 1}] Source: ${entry.sourceUrl}\n${entry.text}`)
    .join("\n\n");
  return `${blocks}\n\nQuestion: ${question}`;
}

/** Models sometimes wrap JSON in a fence despite instructions — strip it defensively. */
function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : raw)!.trim();
}

function parseAnswer(raw: string, context: SearchContextEntry[]): SearchAnswer {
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
    typeof sourceUrl === "string" &&
    context.some((entry) => entry.sourceUrl === sourceUrl)
      ? sourceUrl
      : null;

  return { answer, sourceUrl: validSourceUrl };
}
