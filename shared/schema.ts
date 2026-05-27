import { sql } from "drizzle-orm";
import { pgTable, text, varchar, numeric, integer, timestamp, jsonb, index, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table - Express sessions (OIDC auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - Extended with GruPago profile fields
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  phone: varchar("phone"),
  defaultCurrency: varchar("default_currency").default("MXN"),
  preferredPaymentMethod: varchar("preferred_payment_method").default("card"),
  defaultTipPercent: integer("default_tip_percent").default(10),
  typicalGroupSize: integer("typical_group_size").default(4),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeConnectAccountId: varchar("stripe_connect_account_id"),
  stripeConnectOnboarded: boolean("stripe_connect_onboarded").default(false),
  clabe: varchar("clabe"),
  bankName: varchar("bank_name"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User saved payment methods (Stripe tokens)
export const userPaymentMethods = pgTable("user_payment_methods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  stripePaymentMethodId: varchar("stripe_payment_method_id").notNull(),
  type: varchar("type").notNull(), // "card" | "bank_transfer"
  last4: varchar("last4"),
  brand: varchar("brand"),
  bankName: varchar("bank_name"),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Transaction history - tracks all user activity
export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: varchar("type").notNull(), // "bill_created" | "bill_paid" | "payment_received" | "pool_contribution"
  amount: integer("amount").notNull(), // in cents
  currency: varchar("currency").default("MXN"),
  description: text("description"),
  location: varchar("location"),
  relatedBillId: varchar("related_bill_id"),
  relatedPoolId: varchar("related_pool_id"),
  paymentMethod: varchar("payment_method"),
  status: varchar("status").default("completed"), // "pending" | "completed" | "failed"
  createdAt: timestamp("created_at").defaultNow(),
});

// Bills table (enhanced)
export const bills = pgTable("bills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  restaurantName: text("restaurant_name"),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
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
  userId: varchar("user_id").references(() => users.id),
  title: text("title").notNull(),
  beneficiaryName: text("beneficiary_name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const participants = pgTable("participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  billId: varchar("bill_id").notNull().references(() => paymentBills.id),
  userId: varchar("user_id").references(() => users.id),
  name: text("name").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").default("pending").notNull(),
  paymentLinkId: text("payment_link_id").notNull().unique(),
  stripeSessionId: text("stripe_session_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User groups (saved groups of friends)
export const userGroups = pgTable("user_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  type: varchar("type").default("permanent"),
  members: text("members").array(),
  createdAt: timestamp("created_at").defaultNow(),
});

// User pools (vaquitas)
export const userPools = pgTable("user_pools", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  targetAmount: integer("target_amount").notNull(),
  collectedAmount: integer("collected_amount").default(0),
  deadline: timestamp("deadline"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const poolMembers = pgTable("pool_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  poolId: varchar("pool_id").notNull().references(() => userPools.id),
  name: varchar("name").notNull(),
  amountOwed: integer("amount_owed").notNull(),
  status: varchar("status").default("pending"),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertBillSchema = createInsertSchema(bills).omit({
  id: true,
  createdAt: true,
});

export const insertBillItemSchema = createInsertSchema(billItems).omit({
  id: true,
});

export const insertPaymentBillSchema = createInsertSchema(paymentBills).omit({
  id: true,
  createdAt: true,
});

export const insertParticipantSchema = createInsertSchema(participants).omit({
  id: true,
  createdAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export const insertUserPaymentMethodSchema = createInsertSchema(userPaymentMethods).omit({
  id: true,
  createdAt: true,
});

export const insertUserGroupSchema = createInsertSchema(userGroups).omit({
  id: true,
  createdAt: true,
});

export const insertUserPoolSchema = createInsertSchema(userPools).omit({
  id: true,
  createdAt: true,
});

export const updateUserProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  defaultCurrency: z.string().optional(),
  preferredPaymentMethod: z.enum(["card", "spei"]).optional(),
  defaultTipPercent: z.number().min(0).max(30).optional(),
  typicalGroupSize: z.number().min(1).max(20).optional(),
  clabe: z.string().max(18).optional().nullable(),
  bankName: z.string().optional().nullable(),
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Bill = typeof bills.$inferSelect;
export type BillItem = typeof billItems.$inferSelect;
export type InsertBill = z.infer<typeof insertBillSchema>;
export type InsertBillItem = z.infer<typeof insertBillItemSchema>;
export type PaymentBill = typeof paymentBills.$inferSelect;
export type Participant = typeof participants.$inferSelect;
export type InsertPaymentBill = z.infer<typeof insertPaymentBillSchema>;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type UserPaymentMethod = typeof userPaymentMethods.$inferSelect;
export type InsertUserPaymentMethod = z.infer<typeof insertUserPaymentMethodSchema>;
export type UserGroup = typeof userGroups.$inferSelect;
export type InsertUserGroup = z.infer<typeof insertUserGroupSchema>;
export type UserPool = typeof userPools.$inferSelect;
export type InsertUserPool = z.infer<typeof insertUserPoolSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;
