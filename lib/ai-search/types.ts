export type EntityCardKind = "athlete" | "team" | "game";

export interface AthleteEntityCard {
  kind: "athlete";
  id: string;
  name: string;
  grade?: number | null;
  sportLabel?: string;
  statHighlight?: string;
  url: string;
}

export interface TeamEntityCard {
  kind: "team";
  id: string;
  name: string;
  sport: string;
  gender: string;
  seasonLabel: string;
  record?: { wins: number; losses: number; ties: number } | null;
  statHighlight?: string;
  url: string;
}

export interface GameEntityCard {
  kind: "game";
  id: string;
  opponent: string;
  date: string;
  eventName?: string | null;
  status: string;
  score?: { teamScore: number | null; opponentScore: number | null } | null;
  statHighlight?: string;
  url: string;
}

export type AIOverviewEntityCard =
  | AthleteEntityCard
  | TeamEntityCard
  | GameEntityCard;

export interface ConversationalTurn {
  id: string;
  question: string;
  overview: string;
  sourceUrl: string | null;
  entities: AIOverviewEntityCard[];
  followUpChips: string[];
  timestamp: number;
}

export interface SearchRequestBody {
  question: string;
  conversationId?: string | null;
  history?: Array<{ question: string; answer: string }>;
}

export interface SearchResponse {
  answer: string;
  overview: string;
  sourceUrl: string | null;
  entities: AIOverviewEntityCard[];
  followUpChips: string[];
  conversationId: string | null;
  offlineFallback?: boolean;
}

export interface AutocompleteSuggestion {
  kind: "athlete" | "team" | "game";
  id: string;
  label: string;
  url: string;
}
