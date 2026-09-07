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
