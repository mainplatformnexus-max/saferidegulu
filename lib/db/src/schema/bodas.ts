import {
  pgTable,
  text,
  timestamp,
  integer,
  numeric,
  pgEnum,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bodaStatusEnum = pgEnum("boda_status", ["active", "suspended"]);
export const bodaOnlineStatusEnum = pgEnum("boda_online_status", [
  "online",
  "offline",
]);

export const bodasTable = pgTable("bodas", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(),
  email: text("email"),
  status: bodaStatusEnum("status").notNull().default("active"),
  onlineStatus: bodaOnlineStatusEnum("online_status").notNull().default("offline"),
  rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("5.00"),
  totalRides: integer("total_rides").notNull().default(0),
  totalEarningsUgx: numeric("total_earnings_ugx", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  licenseNumber: text("license_number").notNull(),
  nidNumber: text("nid_number"),
  homeAddress: text("home_address"),
  avatarUrl: text("avatar_url"),
  lastSeen: timestamp("last_seen", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const motosTable = pgTable("motos", {
  id: text("id").primaryKey(),
  bodaId: text("boda_id")
    .notNull()
    .references(() => bodasTable.id),
  plateNumber: text("plate_number").notNull().unique(),
  make: text("make").notNull(),
  model: text("model").notNull(),
  color: text("color").notNull(),
  year: integer("year").notNull(),
  insuranceExpiry: date("insurance_expiry", { mode: "string" }),
  inspectionExpiry: date("inspection_expiry", { mode: "string" }),
});

export const bodaLocationsTable = pgTable("boda_locations", {
  bodaId: text("boda_id")
    .primaryKey()
    .references(() => bodasTable.id),
  lat: numeric("lat", { precision: 10, scale: 7 }).notNull(),
  lng: numeric("lng", { precision: 10, scale: 7 }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertBodaSchema = createInsertSchema(bodasTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertBoda = z.infer<typeof insertBodaSchema>;
export type Boda = typeof bodasTable.$inferSelect;
export type Moto = typeof motosTable.$inferSelect;
