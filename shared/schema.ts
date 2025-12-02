import { sql } from "drizzle-orm";
import { pgTable, text, varchar, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const bills = pgTable("bills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  restaurantName: text("restaurant_name"),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  createdAt: text("created_at").default(sql`now()`),
});

export const billItems = pgTable("bill_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  billId: varchar("bill_id").notNull().references(() => bills.id),
  name: text("name").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
});

// Payment app tables
export const paymentBills = pgTable("payment_bills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  beneficiaryName: text("beneficiary_name").notNull(),
  createdAt: text("created_at").default(sql`now()`),
});

export const participants = pgTable("participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  billId: varchar("bill_id").notNull().references(() => paymentBills.id),
  name: text("name").notNull(),
  amount: integer("amount").notNull(), // stored in cents
  status: text("status").default("pending").notNull(), // "pending" | "paid"
  paymentLinkId: text("payment_link_id").notNull().unique(),
  stripeSessionId: text("stripe_session_id"),
  createdAt: text("created_at").default(sql`now()`),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertBillSchema = createInsertSchema(bills).omit({
  id: true,
  createdAt: true,
  userId: true,
});

export const insertBillItemSchema = createInsertSchema(billItems).omit({
  id: true,
}).merge(z.object({
  quantity: z.number().default(1),
}));

export const insertPaymentBillSchema = createInsertSchema(paymentBills).omit({
  id: true,
  createdAt: true,
});

export const insertParticipantSchema = createInsertSchema(participants).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Bill = typeof bills.$inferSelect;
export type BillItem = typeof billItems.$inferSelect;
export type InsertBill = z.infer<typeof insertBillSchema>;
export type InsertBillItem = z.infer<typeof insertBillItemSchema>;
export type PaymentBill = typeof paymentBills.$inferSelect;
export type Participant = typeof participants.$inferSelect;
export type InsertPaymentBill = z.infer<typeof insertPaymentBillSchema>;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
