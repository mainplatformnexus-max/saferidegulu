import {
  pgTable,
  text,
  timestamp,
  numeric,
  pgEnum,
  integer,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { bodasTable } from "./bodas";

export const rideStatusEnum = pgEnum("ride_status", [
  "active",
  "accepted",
  "done",
  "cancelled",
]);

export const ridesTable = pgTable("rides", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id),
  bodaId: text("boda_id")
    .notNull()
    .references(() => bodasTable.id),
  pickupAddress: text("pickup_address").notNull(),
  dropoffAddress: text("dropoff_address").notNull(),
  pickupLat: numeric("pickup_lat", { precision: 10, scale: 7 }),
  pickupLng: numeric("pickup_lng", { precision: 10, scale: 7 }),
  dropoffLat: numeric("dropoff_lat", { precision: 10, scale: 7 }),
  dropoffLng: numeric("dropoff_lng", { precision: 10, scale: 7 }),
  status: rideStatusEnum("status").notNull().default("active"),
  fareUgx: numeric("fare_ugx", { precision: 10, scale: 2 }).notNull(),
  distanceKm: numeric("distance_km", { precision: 6, scale: 2 }).notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  rating: numeric("rating", { precision: 2, scale: 1 }),
  ratingComment: text("rating_comment"),
  cancellationReason: text("cancellation_reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertRideSchema = createInsertSchema(ridesTable).omit({
  createdAt: true,
});
export type InsertRide = z.infer<typeof insertRideSchema>;
export type Ride = typeof ridesTable.$inferSelect;
