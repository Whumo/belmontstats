import {
  integer,
  numeric,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { athlete } from "../athlete";
import { game } from "../game";

/**
 * diving — per-event shape mirroring swimming, but a judged score instead
 * of a time (FR-032). Deliberately its own table, not consolidated with
 * gameStatSwimming — a judged score and a time are not the same kind of
 * result (explicit DES-016 exception, spec.md).
 */
export const gameStatDiving = pgTable(
  "game_stat_diving",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => game.id),
    athleteId: uuid("athlete_id")
      .notNull()
      .references(() => athlete.id),
    eventName: text("event_name").notNull(),
    judgedScore: numeric("judged_score", { mode: "number" }).notNull(),
    place: integer("place"),
  },
  (table) => [unique().on(table.gameId, table.athleteId, table.eventName)],
);
