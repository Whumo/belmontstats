import type { Gender, SportName } from "@/config/school.config";
import type { GameStatus } from "./effective-status";

const SPORT_LABELS: Record<SportName, string> = {
  soccer: "Soccer",
  field_hockey: "Field Hockey",
  lacrosse: "Lacrosse",
  ice_hockey: "Ice Hockey",
  volleyball: "Volleyball",
  baseball: "Baseball",
  softball: "Softball",
  cross_country: "Cross Country",
  track: "Indoor Track",
  outdoor_track: "Outdoor Track",
  swimming: "Swim & Dive",
  tennis: "Tennis",
  rugby: "Rugby",
};

const GENDER_LABELS: Record<Gender, string> = {
  boys: "Boys",
  girls: "Girls",
};

export function formatSportLabel(sport: SportName, gender: Gender): string {
  return `${GENDER_LABELS[gender]} ${SPORT_LABELS[sport]}`;
}

/** SC-002: every played game shows a distinct, unambiguous state. */
const STATUS_LABELS: Record<GameStatus, string> = {
  scheduled: "Not played yet",
  awaiting_stats: "Stats pending",
  stats_submitted: "Stats recorded",
  corrected: "Stats recorded (corrected)",
  final_score_only: "Final score", // NEW, FR-018
  no_data_available: "No data available", // NEW, FR-034
  stats_synced: "Auto-synced", // NEW, FR-036
};

export function formatStatusLabel(status: GameStatus): string {
  return STATUS_LABELS[status];
}
