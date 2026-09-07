import { pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { athlete } from "./athlete";
import { team } from "./team";

export const rosterEntry = pgTable(
  "roster_entry",
  {
    athleteId: uuid("athlete_id")
      .notNull()
      .references(() => athlete.id),
    teamId: uuid("team_id")
      .notNull()
      .references(() => team.id),
  },
  (table) => [primaryKey({ columns: [table.athleteId, table.teamId] })],
);
