import { pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { season } from "./season";

export const genderEnum = pgEnum("gender", ["boys", "girls"]);

export const team = pgTable(
  "team",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sport: text("sport").notNull(),
    gender: genderEnum("gender").notNull(),
    seasonId: uuid("season_id")
      .notNull()
      .references(() => season.id),
  },
  (table) => [unique().on(table.sport, table.gender, table.seasonId)],
);
