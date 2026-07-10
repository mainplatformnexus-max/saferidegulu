import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const activityTypeEnum = pgEnum("activity_type", [
  "user_registered",
  "ride_completed",
  "ride_cancelled",
  "boda_online",
  "payment",
  "suspension",
]);

export const activitiesTable = pgTable("activities", {
  id: text("id").primaryKey(),
  type: activityTypeEnum("type").notNull(),
  description: text("description").notNull(),
  actorName: text("actor_name"),
  actorId: text("actor_id"),
  actorRole: text("actor_role"),
  userId: text("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertActivitySchema = createInsertSchema(activitiesTable).omit({
  createdAt: true,
});
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activitiesTable.$inferSelect;
