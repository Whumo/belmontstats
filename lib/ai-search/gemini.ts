import { GoogleGenAI } from "@google/genai";
import { AISearchUnavailableError } from "@/lib/errors";
import type { ToolDefinition } from "./tools";

/**
 * research.md #5 originally chose gemini-3.1-flash-lite via the
 * Interactions API — the newest Flash-Lite tier available at the time
 * (cheaper/faster than plain Flash), matching this feature's small
 * per-query workload. Upgraded to gemini-3.5-flash-lite once it shipped,
 * same tier/tradeoff, newer model.
 */
const MODEL = "gemini-3.5-flash-lite";

/** Hard ceiling on tool-call round trips per question — avoids an infinite loop if the model keeps calling tools. */
const MAX_TOOL_ROUNDS = 4;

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

function isFunctionCallStep(
  step: unknown,
): step is {
  type: "function_call";
  id: string;
  name: string;
  arguments: Record<string, unknown>;
} {
  return (
    typeof step === "object" &&
    step !== null &&
    (step as { type?: unknown }).type === "function_call"
  );
}

function extractModelOutputText(steps: unknown[]): string | null {
  for (const step of steps) {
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
  return null;
}

export interface ToolConfig {
  definitions: ToolDefinition[];
  execute: (name: string, args: Record<string, unknown>) => Promise<unknown>;
}

/**
 * Sends `prompt` to Gemini Flash-Lite and returns its raw text answer.
 * When `toolConfig` is provided, the model may call one or more of the
 * declared tools before answering — this function executes each call via
 * `toolConfig.execute()` and feeds the result back (research.md #1),
 * looping up to MAX_TOOL_ROUNDS times.
 */
export async function askGemini(
  prompt: string,
  systemInstruction: string,
  toolConfig?: ToolConfig,
): Promise<string> {
  const model = getClient();
  const tools = toolConfig?.definitions.map((d) => ({
    type: "function" as const,
    name: d.name,
    description: d.description,
    parameters: d.parameters,
  }));

  let interaction;
  try {
    interaction = await model.interactions.create({
      model: MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      tools,
    });
  } catch {
    throw new AISearchUnavailableError();
  }

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const steps: unknown[] = interaction.steps;
    const text = extractModelOutputText(steps);
    if (text !== null) {
      return text;
    }

    const callSteps = steps.filter(isFunctionCallStep);
    if (callSteps.length === 0 || !toolConfig) {
      break;
    }

    const results = await Promise.all(
      callSteps.map(async (step) => {
        const result = await toolConfig.execute(step.name, step.arguments);
        return {
          type: "function_result" as const,
          call_id: step.id,
          name: step.name,
          result: JSON.stringify(result),
        };
      }),
    );

    try {
      interaction = await model.interactions.create({
        model: MODEL,
        previous_interaction_id: interaction.id,
        input: results,
        system_instruction: systemInstruction,
        tools,
      });
    } catch {
      throw new AISearchUnavailableError();
    }
  }

  throw new AISearchUnavailableError();
}
