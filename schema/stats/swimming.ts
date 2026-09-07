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

export const gameStatSwimming = pgTable(
  "game_stat_swimming",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => game.id),
    athleteId: uuid("athlete_id")
      .notNull()
      .references(() => athlete.id),
    eventName: text("event_name").notNull(),
    timeSeconds: numeric("time_seconds", { mode: "number" }).notNull(),
    place: integer("place"),
  },
  (table) => [
    unique().on(table.gameId, table.athleteId, table.eventName),
  ],
);
