# Contract: Gemini Tool Calling for Question Answering

## `askGemini()` (`lib/ai-search/gemini.ts`) — MODIFIED

**Before**: `askGemini(prompt: string, systemInstruction: string): Promise<string>` — no tools, expects the full context dumped into `prompt`.

**After**: gains a `tools` parameter passed straight through to `interactions.create({ model, input, system_instruction, tools })`. The response-handling loop (walking `interaction.steps` for `model_output`) is extended to also detect and execute tool-call steps, feeding results back to the model per the SDK's tool-calling round-trip, before returning the final text answer.

## Tool definitions (`lib/ai-search/tools.ts`) — NEW

```ts
const tools: Tool[] = [
  {
    name: "getAthleteStats",
    description: "Look up season statistics for an athlete by name.",
    parameters: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
  },
  {
    name: "getTeamSchedule",
    description: "Look up a team's schedule and record by sport/gender name.",
    parameters: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
  },
];
```

**Handler behavior** (Issue 5, Test Review):
- Single match → returns that entity's full rollup/schedule data as the tool result.
- Zero matches → returns an explicit "no match" result; the model is instructed (system prompt) to fall back to the cached season summary rather than guessing.
- 2+ matches (ambiguous name) → returns ALL matching entities' data; the system prompt instructs the model to disambiguate using surrounding question context rather than silently picking one (spec FR-006, founder-accepted tradeoff: reintroduces a small amount of token bloat, scoped only to the matched entities, in exchange for not silently guessing wrong).

## `search.ts` orchestration — MODIFIED

**Before**: builds one giant prompt from `buildSearchContext()` (full-dataset dump) on every question.

**After**: calls `askGemini(question, systemInstruction, { tools })`. If the model's response indicates no tool was called (a generic question), the system prompt directs it to use the cached compact season summary (`lib/ai-search/cache.ts`'s `getCachedSummary()`, rebuilding via a narrower version of `context.ts`'s formatting logic if the cache is empty/stale) instead of the removed full-context dump.

**System instruction addition**: explicitly tells the model to decline (not guess) when neither a tool call nor the season summary can answer the question (FR-007, unchanged principle from the existing system prompt's "say so explicitly instead of guessing" instruction, extended to cover the new tool-calling shape).
