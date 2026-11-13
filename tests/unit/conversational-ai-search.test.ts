import { describe, expect, it, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";

const createMock = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    interactions = { create: createMock };
  },
}));

import { askGemini, askGeminiWithInteraction, getLastInteractionId } from "@/lib/ai-search/gemini";
import type {
  AthleteEntityCard,
  TeamEntityCard,
  GameEntityCard,
  SearchResponse,
} from "@/lib/ai-search/types";

const projectRoot = path.resolve(import.meta.dirname, "../..");

describe("Conversational Google AI Overview Search", () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-key";
    createMock.mockReset();
  });

  describe("Multi-turn Interaction Chaining in gemini.ts", () => {
    it("passes previous_interaction_id when continuing a conversation", async () => {
      createMock.mockResolvedValueOnce({
        id: "int_followup",
        steps: [
          {
            type: "model_output",
            content: [{ type: "text", text: '{"answer":"They won 3-1","sourceUrl":null}' }],
          },
        ],
      });

      const result = await askGeminiWithInteraction(
        "What was the score?",
        "You are sports assistant",
        undefined,
        "int_previous_turn",
      );

      expect(result.text).toBe('{"answer":"They won 3-1","sourceUrl":null}');
      expect(result.interactionId).toBe("int_followup");
      expect(createMock).toHaveBeenCalledTimes(1);

      const callArgs = createMock.mock.calls[0]![0];
      expect(callArgs.previous_interaction_id).toBe("int_previous_turn");
      expect(callArgs.input).toBe("What was the score?");
      expect(getLastInteractionId()).toBe("int_followup");
    });

    it("gracefully retries without previous_interaction_id if the interaction is stale", async () => {
      createMock
        .mockRejectedValueOnce(new Error("Interaction int_stale expired"))
        .mockResolvedValueOnce({
          id: "int_fresh_fallback",
          steps: [
            {
              type: "model_output",
              content: [{ type: "text", text: '{"answer":"Fresh start answer","sourceUrl":null}' }],
            },
          ],
        });

      const result = await askGeminiWithInteraction(
        "Who scored?",
        "System prompt",
        undefined,
        "int_stale",
      );

      expect(result.text).toBe('{"answer":"Fresh start answer","sourceUrl":null}');
      expect(result.interactionId).toBe("int_fresh_fallback");
      expect(createMock).toHaveBeenCalledTimes(2);

      // First call attempted with stale interaction
      expect(createMock.mock.calls[0]![0].previous_interaction_id).toBe("int_stale");
      // Second call retried fresh without previous_interaction_id
      expect(createMock.mock.calls[1]![0].previous_interaction_id).toBeUndefined();
    });

    it("askGemini convenience wrapper returns string while updating interaction ID", async () => {
      createMock.mockResolvedValueOnce({
        id: "int_conv_wrapper",
        steps: [
          {
            type: "model_output",
            content: [{ type: "text", text: '{"answer":"Jane scored 2 goals","sourceUrl":null}' }],
          },
        ],
      });

      const text = await askGemini("How many goals?", "System", undefined, "int_turn_1");
      expect(text).toBe('{"answer":"Jane scored 2 goals","sourceUrl":null}');
      expect(getLastInteractionId()).toBe("int_conv_wrapper");
    });
  });

  describe("Shared Types Contract & Entity Card Structures", () => {
    it("satisfies the athlete entity card contract", () => {
      const card: AthleteEntityCard = {
        kind: "athlete",
        id: "ath-123",
        name: "Riley Nakamura",
        grade: 11,
        sportLabel: "Girls Soccer",
        statHighlight: "4 goals · 2 assists",
        url: "/athlete/ath-123",
      };
      expect(card.kind).toBe("athlete");
      expect(card.name).toBe("Riley Nakamura");
      expect(card.url).toMatch(/^\/athlete\//);
    });

    it("satisfies the team entity card contract", () => {
      const card: TeamEntityCard = {
        kind: "team",
        id: "team-456",
        name: "Girls Varsity Soccer",
        sport: "soccer",
        gender: "girls",
        seasonLabel: "Fall 2026",
        record: { wins: 8, losses: 2, ties: 1 },
        statHighlight: "Record: 8-2-1",
        url: "/team/team-456",
      };
      expect(card.kind).toBe("team");
      expect(card.statHighlight).toContain("8-2-1");
      expect(card.url).toMatch(/^\/team\//);
    });

    it("satisfies the game box score entity card contract", () => {
      const card: GameEntityCard = {
        kind: "game",
        id: "game-789",
        opponent: "Winchester",
        date: "2026-10-14",
        eventName: null,
        status: "final",
        score: { teamScore: 3, opponentScore: 1 },
        statHighlight: "W 3-1",
        url: "/box-score/game-789",
      };
      expect(card.kind).toBe("game");
      expect(card.statHighlight).toBe("W 3-1");
      expect(card.url).toMatch(/^\/box-score\//);
    });

    it("satisfies the SearchResponse contract with overview, entities, follow-up chips, and conversationId", () => {
      const response: SearchResponse = {
        answer: "Jane Doe scored 3 goals.",
        overview: "Jane Doe scored 3 goals.",
        sourceUrl: "/athlete/ath-123",
        entities: [
          {
            kind: "athlete",
            id: "ath-123",
            name: "Jane Doe",
            url: "/athlete/ath-123",
          },
        ],
        followUpChips: [
          "What was their previous match?",
          "Who scored the most goals?",
          "Next upcoming game?",
        ],
        conversationId: "conv-session-123",
      };

      expect(response.overview).toBeDefined();
      expect(response.entities).toHaveLength(1);
      expect(response.followUpChips).toHaveLength(3);
      expect(response.conversationId).toBe("conv-session-123");
    });
  });

  describe("Component Source Inspection & Humanizer Compliance", () => {
    const searchFiles = [
      "app/(public)/search/page.tsx",
      "app/(public)/search/search-form.tsx",
      "app/(public)/search/ai-overview-card.tsx",
      "app/(public)/search/ai-overview-skeleton.tsx",
      "app/(public)/search/entity-card-grid.tsx",
      "app/(public)/search/follow-up-chips.tsx",
    ];

    it("verifies all search components exist in assigned paths", () => {
      for (const relPath of searchFiles) {
        const fullPath = path.join(projectRoot, relPath);
        expect(fs.existsSync(fullPath)).toBe(true);
      }
    });

    it("verifies AI Overview card includes authentic sparkles badge and framer-motion animation", () => {
      const overviewCard = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/ai-overview-card.tsx"),
        "utf-8",
      );
      expect(overviewCard).toContain("AI Overview");
      expect(overviewCard).toContain("Sparkles");
      expect(overviewCard).toContain("framer-motion");
      expect(overviewCard).toContain("motion.div");
      expect(overviewCard).toContain("sourceUrl");
    });

    it("verifies AI Overview skeleton screen uses Framer Motion shimmer and pulse animations", () => {
      const skeleton = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/ai-overview-skeleton.tsx"),
        "utf-8",
      );
      expect(skeleton).toContain("framer-motion");
      expect(skeleton).toContain("motion.div");
      expect(skeleton).toContain("translateX");
      expect(skeleton).toContain("Generating AI Overview");
      expect(skeleton).toContain("role=\"status\"");
    });

    it("verifies EntityCardGrid links to athletes, teams, and box scores with Marauder styles", () => {
      const grid = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/entity-card-grid.tsx"),
        "utf-8",
      );
      expect(grid).toContain("entity.kind === \"athlete\"");
      expect(grid).toContain("entity.kind === \"team\"");
      expect(grid).toContain("entity.kind === \"game\"");
      expect(grid).toContain("Box Score");
      expect(grid).toContain("framer-motion");
    });

    it("verifies FollowUpChips renders interactive suggestions with onSelect callback", () => {
      const chips = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/follow-up-chips.tsx"),
        "utf-8",
      );
      expect(chips).toContain("Suggested follow up questions");
      expect(chips).toContain("onSelect(chip)");
    });

    it("verifies search form supports multi-turn turns, conversationId, topic reset, and offline status", () => {
      const form = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/search-form.tsx"),
        "utf-8",
      );
      expect(form).toContain("turns");
      expect(form).toContain("conversationId");
      expect(form).toContain("handleResetTopic");
      expect(form).toContain("New Topic");
      expect(form).toContain("isOffline");
      expect(form).toContain("Offline Mode Active");
      expect(form).toContain("autocomplete");
      expect(form).toContain("role=\"status\"");
      expect(form).toContain("role=\"alert\"");
    });

    it("verifies single AI Overview card is updated in place without stacking multiple cards", () => {
      const form = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/search-form.tsx"),
        "utf-8",
      );
      expect(form).toContain("AIOverviewSkeleton");
      expect(form).toContain("latestTurn");
      expect(form).not.toMatch(/turns\.map\([^)]*\)\s*=>\s*\(?<AIOverviewCard/);
      expect(form).toContain("<AIOverviewCard");
    });

    it("verifies search form auto-runs query from URL parameter ?q= or initialQuery", () => {
      const form = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/search-form.tsx"),
        "utf-8",
      );
      expect(form).toContain("initialQuery");
      expect(form).toContain("URLSearchParams");
      expect(form).toContain("executeSearch");
    });

    it("verifies suggested starter questions are removed from search form", () => {
      const form = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/search-form.tsx"),
        "utf-8",
      );
      expect(form).not.toContain("Suggested starter questions");
      expect(form).not.toContain("Who scored the most goals?");
    });

    it("verifies Conversational Sports Search badge/pill is removed from /search page.tsx", () => {
      const page = fs.readFileSync(
        path.join(projectRoot, "app/(public)/search/page.tsx"),
        "utf-8",
      );
      expect(page).not.toContain("Conversational Sports Search");
      expect(page).not.toContain("Sparkles");
    });

    it("strictly verifies user-facing text contains NO em dashes (—), en dashes (–), or double hyphens (--)", () => {
      for (const relPath of searchFiles) {
        const content = fs.readFileSync(path.join(projectRoot, relPath), "utf-8");
        expect(content).not.toContain("—");
        expect(content).not.toContain("–");
        expect(content).not.toContain(" -- ");
      }
    });

    it("strictly verifies user-facing text contains NO AI buzzwords or filler clichés", () => {
      const bannedWords = [
        "delve",
        "testament",
        "pivotal",
        "landscape",
        "beacon",
        "rich tapestry",
        "tapestry",
        "groundbreaking",
        "revolutionize",
        "nestled",
      ];
      for (const relPath of searchFiles) {
        const content = fs.readFileSync(path.join(projectRoot, relPath), "utf-8").toLowerCase();
        for (const word of bannedWords) {
          expect(content).not.toContain(word);
        }
      }
    });
  });
});
