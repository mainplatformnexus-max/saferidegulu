import {
  pgTable,
  text,
  timestamp,
  numeric,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { bodasTable } from "./bodas";

export const requestsTable = pgTable("requests", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id),
  bodaId: text("boda_id").references(() => bodasTable.id),
  status: text("status").notNull().default("active"),
  pickupAddress: text("pickup_address").notNull(),
  dropoffAddress: text("dropoff_address").notNull(),
  pickupLat: numeric("pickup_lat", { precision: 10, scale: 7 }),
  pickupLng: numeric("pickup_lng", { precision: 10, scale: 7 }),
  dropoffLat: numeric("dropoff_lat", { precision: 10, scale: 7 }),
  dropoffLng: numeric("dropoff_lng", { precision: 10, scale: 7 }),
  fareEstimateUgx: numeric("fare_estimate_ugx", {
    precision: 10,
    scale: 2,
  }).notNull(),
  actualFareUgx: numeric("actual_fare_ugx", { precision: 10, scale: 2 }),
  distanceKm: numeric("distance_km", { precision: 6, scale: 2 }),
  cancellationReason: text("cancellation_reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertRequestSchema = createInsertSchema(requestsTable).omit({
  createdAt: true,
});
export type InsertRequest = z.infer<typeof insertRequestSchema>;
export type Request = typeof requestsTable.$inferSelect;
