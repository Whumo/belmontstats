import {
  schoolConfig,
  type Gender,
  type SportName,
} from "@/config/school.config";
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

/** Gender-free sport name — for contexts (e.g. the Alumni page) that group boys/girls together under one sport heading. */
export function formatSportName(sport: SportName): string {
  return SPORT_LABELS[sport];
}

export function formatGenderLabel(gender: Gender): string {
  return GENDER_LABELS[gender];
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

const IN_STATE_SUFFIX = new RegExp(`\\s*\\(${schoolConfig.homeState}\\)$`, "i");

/**
 * FR-008 (003-v3-roadmap/design-overhaul): MaxPreps-sourced opponent
 * names carry a state suffix (e.g. "Weston (MA)") — redundant for the
 * home school's own visitors. Suppresses only the home state's suffix;
 * genuine out-of-state opponents keep theirs. Used everywhere an
 * opponent name renders, so the same game reads consistently across the
 * whole site (team page, box score, search, the 3 new pages).
 */
export function formatOpponentName(rawName: string): string {
  return rawName.replace(IN_STATE_SUFFIX, "");
}

const SECONDS_PER_HOUR = 3600;

/**
 * FR-010 (003-v3-roadmap/design-overhaul): time-type results (XC/track)
 * are stored as raw seconds with no formatter anywhere in the codebase
 * today — renders as mm:ss.cc, extending to h:mm:ss.cc only if needed.
 */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const remaining = totalSeconds - hours * SECONDS_PER_HOUR;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining - minutes * 60;
  const secondsStr = seconds.toFixed(2).padStart(5, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${secondsStr}`;
  }
  return `${minutes}:${secondsStr}`;
}
