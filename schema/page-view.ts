import { pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const viewTypeEnum = pgEnum("view_type", ["fan", "crew"]);

/**
 * Privacy-safe page view telemetry table.
 * Stores anonymous page views distinguishing public fans from stat crew entries.
 * Never stores raw IP addresses, cookies, or user identifiers.
 */
export const pageView = pgTable("page_view", {
  id: uuid("id").primaryKey().defaultRandom(),
  path: text("path").notNull(),
  viewType: viewTypeEnum("view_type").notNull().default("fan"),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
  userAgentHash: text("user_agent_hash"),
  teamId: uuid("team_id"),
  gameId: uuid("game_id"),
});

export type PageView = typeof pageView.$inferSelect;
export type NewPageView = typeof pageView.$inferInsert;
export type ViewType = "fan" | "crew";
