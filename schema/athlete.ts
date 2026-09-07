import { integer, pgTable, text, uuid } from "drizzle-orm/pg-core";

export const athlete = pgTable("athlete", {
  id: uuid("id").primaryKey().defaultRandom(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  grade: integer("grade"),
});
