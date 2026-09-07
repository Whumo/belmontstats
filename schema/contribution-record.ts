import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { game } from "./game";

/** ARCH-002 audit trail: actor, action, resource, IP, timestamp. */
export const contributionActionEnum = pgEnum("contribution_action", [
  "submit",
  "edit",
  "revoke",
]);

export const contributionRecord = pgTable("contribution_record", {
  id: uuid("id").primaryKey().defaultRandom(),
  gameId: uuid("game_id")
    .notNull()
    .references(() => game.id),
  /** Self-reported, not authenticated (FR-009) — "admin" for revoke actions. */
  contributorName: text("contributor_name").notNull(),
  action: contributionActionEnum("action").notNull(),
  /** Denormalized resource reference for direct audit-trail queries. */
  resource: text("resource").notNull(),
  ipAddress: text("ip_address").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
