import { date, pgTable, text, uuid } from "drizzle-orm/pg-core";

export const season = pgTable("season", {
  id: uuid("id").primaryKey().defaultRandom(),
  label: text("label").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
});
