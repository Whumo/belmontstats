import { GoogleGenAI } from "@google/genai";
import { AISearchUnavailableError } from "@/lib/errors";

/**
 * research.md #5: gemini-3.1-flash-lite via the Interactions API — the
 * newest Flash-Lite tier actually available (cheaper/faster than plain
 * Flash), matching this feature's small per-query workload.
 */
const MODEL = "gemini-3.1-flash-lite";

function requireApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is required");
  }
  return apiKey;
}

let client: GoogleGenAI | undefined;

function getClient(): GoogleGenAI {
  client ??= new GoogleGenAI({ apiKey: requireApiKey() });
  return client;
}

/** Narrows one of the SDK's internal (unexported) Step union members without needing its type name. */
function isModelOutputText(
  part: unknown,
): part is { type: "text"; text: string } {
  return (
    typeof part === "object" &&
    part !== null &&
    (part as { type?: unknown }).type === "text" &&
    typeof (part as { text?: unknown }).text === "string"
  );
}

/** Sends `prompt` (question + fetched public data, research.md #5 — no RAG) to Gemini Flash-Lite and returns its raw text answer. */
export async function askGemini(
  prompt: string,
  systemInstruction: string,
): Promise<string> {
  let interaction;
  try {
    interaction = await getClient().interactions.create({
      model: MODEL,
      input: prompt,
      system_instruction: systemInstruction,
    });
  } catch {
    throw new AISearchUnavailableError();
  }

  for (const step of interaction.steps) {
    if (
      typeof step === "object" &&
      step !== null &&
      (step as { type?: unknown }).type === "model_output"
    ) {
      const content = (step as { content?: unknown[] }).content ?? [];
      const text = content
        .filter(isModelOutputText)
        .map((part) => part.text)
        .join("")
        .trim();
      if (text.length > 0) {
        return text;
      }
    }
  }
  throw new AISearchUnavailableError();
}
