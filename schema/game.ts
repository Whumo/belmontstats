import {
  boolean,
  date,
  pgEnum,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { team } from "./team";

export const gameStatusEnum = pgEnum("game_status", [
  "scheduled",
  "awaiting_stats",
  "stats_submitted",
  "corrected",
  // NEW (FR-018, FR-034, FR-036, 002-full-season-data-rollout): isolated
  // migration wave — see data-model.md Migrations #1. No application code
  // referenced these 3 values until Migration 1 was confirmed live.
  "final_score_only",
  "no_data_available",
  "stats_synced",
]);

export const homeAwayEnum = pgEnum("home_away", ["home", "away"]);

export const game = pgTable("game", {
  id: uuid("id").primaryKey().defaultRandom(),
  teamId: uuid("team_id")
    .notNull()
    .references(() => team.id),
  opponent: text("opponent").notNull(),
  date: date("date").notNull(),
  homeAway: homeAwayEnum("home_away").notNull(),
  gameStatus: gameStatusEnum("game_status").notNull().default("scheduled"),
  /** The external schedule source's id for this game (FR-013/FR-014). */
  externalSourceId: text("external_source_id").unique(),
  /** Hashed access code (research.md #3) — never stored in plaintext. */
  pinHash: text("pin_hash").notNull(),
  pinRevoked: boolean("pin_revoked").notNull().default(false),
});
