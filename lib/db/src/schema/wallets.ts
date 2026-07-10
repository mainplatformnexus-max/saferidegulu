import { pgTable, text, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const transactionTypeEnum = pgEnum("transaction_type", [
  "topup",
  "payment",
  "refund",
  "bonus",
]);
export const transactionStatusEnum = pgEnum("transaction_status", [
  "completed",
  "pending",
  "failed",
]);

export const walletsTable = pgTable("wallets", {
  userId: text("user_id")
    .primaryKey()
    .references(() => usersTable.id),
  balanceUgx: numeric("balance_ugx", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  totalTopUps: numeric("total_top_ups", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  totalSpent: numeric("total_spent", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  currency: text("currency").notNull().default("UGX"),
});

export const transactionsTable = pgTable("transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id),
  type: transactionTypeEnum("type").notNull(),
  amountUgx: numeric("amount_ugx", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull(),
  status: transactionStatusEnum("status").notNull().default("completed"),
  referenceId: text("reference_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertWalletSchema = createInsertSchema(walletsTable);
export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({
  createdAt: true,
});
export type InsertWallet = z.infer<typeof insertWalletSchema>;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Wallet = typeof walletsTable.$inferSelect;
export type Transaction = typeof transactionsTable.$inferSelect;
