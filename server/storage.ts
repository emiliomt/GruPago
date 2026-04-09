import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@shared/schema";
import { eq, desc, and, sql } from "drizzle-orm";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const sqlClient = neon(databaseUrl);
const db = drizzle(sqlClient, { schema });

export interface IStorage {
  // User operations (Required for Replit Auth)
  getUser(id: string): Promise<schema.User | undefined>;
  upsertUser(user: schema.UpsertUser): Promise<schema.User>;
  updateUserProfile(id: string, profile: schema.UpdateUserProfile): Promise<schema.User | undefined>;
  updateStripeCustomerId(id: string, stripeCustomerId: string): Promise<void>;
  
  // User payment methods
  getUserPaymentMethods(userId: string): Promise<schema.UserPaymentMethod[]>;
  addUserPaymentMethod(method: schema.InsertUserPaymentMethod): Promise<schema.UserPaymentMethod>;
  removeUserPaymentMethod(id: string, userId: string): Promise<void>;
  setDefaultPaymentMethod(id: string, userId: string): Promise<void>;
  
  // Transactions
  getUserTransactions(userId: string, limit?: number): Promise<schema.Transaction[]>;
  createTransaction(transaction: schema.InsertTransaction): Promise<schema.Transaction>;
  getUserSpendingSummary(userId: string): Promise<{ totalSpent: number; totalReceived: number; thisMonth: { spent: number; received: number } }>;
  
  // User groups
  getUserGroups(userId: string): Promise<schema.UserGroup[]>;
  createUserGroup(group: schema.InsertUserGroup): Promise<schema.UserGroup>;
  deleteUserGroup(id: string, userId: string): Promise<void>;
  
  // Bill operations
  createBill(bill: schema.InsertBill): Promise<schema.Bill>;
  getBill(id: string): Promise<schema.Bill | undefined>;
  addBillItems(items: schema.InsertBillItem[]): Promise<schema.BillItem[]>;
  getBillItems(billId: string): Promise<schema.BillItem[]>;

  // Payment bill operations
  createPaymentBill(bill: schema.InsertPaymentBill, participants: schema.InsertParticipant[]): Promise<schema.PaymentBill>;
  getPaymentBill(billId: string): Promise<schema.PaymentBill | undefined>;
  getPaymentBillWithParticipants(billId: string): Promise<{ bill: schema.PaymentBill; participants: schema.Participant[] } | undefined>;
  getUserPaymentBills(userId: string): Promise<schema.PaymentBill[]>;

  // Participant operations
  getParticipantByPaymentLink(paymentLinkId: string): Promise<schema.Participant | undefined>;
  updateParticipantStatus(paymentLinkId: string, status: "paid" | "pending"): Promise<schema.Participant | undefined>;
  updateParticipantStripeSession(paymentLinkId: string, stripeSessionId: string): Promise<schema.Participant | undefined>;
  getParticipantByStripeSessionId(sessionId: string): Promise<schema.Participant | undefined>;
  
  // Stripe Connect
  updateStripeConnectAccount(userId: string, accountId: string): Promise<void>;
  markStripeConnectOnboarded(userId: string): Promise<void>;
}

class DbStorage implements IStorage {
  // User operations (Required for Replit Auth)
  async getUser(id: string): Promise<schema.User | undefined> {
    const result = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, id))
      .limit(1);
    return result[0];
  }

  async upsertUser(userData: schema.UpsertUser): Promise<schema.User> {
    const [user] = await db
      .insert(schema.users)
      .values(userData)
      .onConflictDoUpdate({
        target: schema.users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserProfile(id: string, profile: schema.UpdateUserProfile): Promise<schema.User | undefined> {
    const result = await db
      .update(schema.users)
      .set({ ...profile, updatedAt: new Date() })
      .where(eq(schema.users.id, id))
      .returning();
    return result[0];
  }

  async updateStripeCustomerId(id: string, stripeCustomerId: string): Promise<void> {
    await db
      .update(schema.users)
      .set({ stripeCustomerId, updatedAt: new Date() })
      .where(eq(schema.users.id, id));
  }

  // User payment methods
  async getUserPaymentMethods(userId: string): Promise<schema.UserPaymentMethod[]> {
    try {
      const result = await db
        .select()
        .from(schema.userPaymentMethods)
        .where(eq(schema.userPaymentMethods.userId, userId))
        .orderBy(desc(schema.userPaymentMethods.isDefault));
      return result ?? [];
    } catch (error) {
      console.error("Error querying payment methods:", error);
      return [];
    }
  }

  async addUserPaymentMethod(method: schema.InsertUserPaymentMethod): Promise<schema.UserPaymentMethod> {
    const [result] = await db
      .insert(schema.userPaymentMethods)
      .values(method)
      .returning();
    return result;
  }

  async removeUserPaymentMethod(id: string, userId: string): Promise<void> {
    await db
      .delete(schema.userPaymentMethods)
      .where(and(
        eq(schema.userPaymentMethods.id, id),
        eq(schema.userPaymentMethods.userId, userId)
      ));
  }

  async setDefaultPaymentMethod(id: string, userId: string): Promise<void> {
    await db
      .update(schema.userPaymentMethods)
      .set({ isDefault: false })
      .where(eq(schema.userPaymentMethods.userId, userId));
    
    await db
      .update(schema.userPaymentMethods)
      .set({ isDefault: true })
      .where(and(
        eq(schema.userPaymentMethods.id, id),
        eq(schema.userPaymentMethods.userId, userId)
      ));
  }

  // Transactions
  async getUserTransactions(userId: string, limit = 50): Promise<schema.Transaction[]> {
    return await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, userId))
      .orderBy(desc(schema.transactions.createdAt))
      .limit(limit);
  }

  async createTransaction(transaction: schema.InsertTransaction): Promise<schema.Transaction> {
    const [result] = await db
      .insert(schema.transactions)
      .values(transaction)
      .returning();
    return result;
  }

  async getUserSpendingSummary(userId: string): Promise<{ totalSpent: number; totalReceived: number; thisMonth: { spent: number; received: number } }> {
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const allTransactions = await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, userId));

    const monthTransactions = allTransactions.filter(
      t => t.createdAt && new Date(t.createdAt) >= firstDayOfMonth
    );

    const totalSpent = allTransactions
      .filter(t => t.type === 'bill_paid' || t.type === 'pool_contribution')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalReceived = allTransactions
      .filter(t => t.type === 'payment_received')
      .reduce((sum, t) => sum + t.amount, 0);

    const monthSpent = monthTransactions
      .filter(t => t.type === 'bill_paid' || t.type === 'pool_contribution')
      .reduce((sum, t) => sum + t.amount, 0);

    const monthReceived = monthTransactions
      .filter(t => t.type === 'payment_received')
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      totalSpent,
      totalReceived,
      thisMonth: {
        spent: monthSpent,
        received: monthReceived,
      },
    };
  }

  // User groups
  async getUserGroups(userId: string): Promise<schema.UserGroup[]> {
    return await db
      .select()
      .from(schema.userGroups)
      .where(eq(schema.userGroups.userId, userId));
  }

  async createUserGroup(group: schema.InsertUserGroup): Promise<schema.UserGroup> {
    const [result] = await db
      .insert(schema.userGroups)
      .values(group)
      .returning();
    return result;
  }

  async deleteUserGroup(id: string, userId: string): Promise<void> {
    await db
      .delete(schema.userGroups)
      .where(and(
        eq(schema.userGroups.id, id),
        eq(schema.userGroups.userId, userId)
      ));
  }

  // Bill operations
  async createBill(insertBill: schema.InsertBill): Promise<schema.Bill> {
    const result = await db
      .insert(schema.bills)
      .values(insertBill)
      .returning();
    return result[0];
  }

  async getBill(id: string): Promise<schema.Bill | undefined> {
    const result = await db
      .select()
      .from(schema.bills)
      .where(eq(schema.bills.id, id))
      .limit(1);
    return result[0];
  }

  async addBillItems(items: schema.InsertBillItem[]): Promise<schema.BillItem[]> {
    if (items.length === 0) return [];
    const result = await db
      .insert(schema.billItems)
      .values(items)
      .returning();
    return result;
  }

  async getBillItems(billId: string): Promise<schema.BillItem[]> {
    return await db
      .select()
      .from(schema.billItems)
      .where(eq(schema.billItems.billId, billId));
  }

  // Payment bill operations
  async createPaymentBill(
    bill: schema.InsertPaymentBill,
    participants: schema.InsertParticipant[]
  ): Promise<schema.PaymentBill> {
    const hasUser = bill.userId && bill.userId.trim().length > 0;
    let paymentBill: schema.PaymentBill;
    
    if (hasUser) {
      const result = await db
        .insert(schema.paymentBills)
        .values({
          title: bill.title,
          beneficiaryName: bill.beneficiaryName,
          userId: bill.userId!,
        })
        .returning();
      paymentBill = result[0];
    } else {
      const newId = crypto.randomUUID();
      const insertData: typeof schema.paymentBills.$inferInsert = {
        id: newId,
        title: bill.title,
        beneficiaryName: bill.beneficiaryName,
      };
      await db
        .insert(schema.paymentBills)
        .values(insertData);
      const fetched = await db
        .select()
        .from(schema.paymentBills)
        .where(eq(schema.paymentBills.id, newId))
        .limit(1);
      paymentBill = fetched[0];
    }
    
    if (!paymentBill) {
      throw new Error('Failed to create payment bill - no result returned');
    }

    if (participants.length > 0) {
      const participantsToInsert = participants.map(p => ({
        ...p,
        billId: paymentBill.id,
        status: p.status || "pending",
      }));
      await db
        .insert(schema.participants)
        .values(participantsToInsert);
    }

    return paymentBill;
  }

  async getPaymentBill(billId: string): Promise<schema.PaymentBill | undefined> {
    const result = await db
      .select()
      .from(schema.paymentBills)
      .where(eq(schema.paymentBills.id, billId))
      .limit(1);
    return result[0];
  }

  async getPaymentBillWithParticipants(
    billId: string
  ): Promise<{ bill: schema.PaymentBill; participants: schema.Participant[] } | undefined> {
    const bill = await this.getPaymentBill(billId);
    if (!bill) return undefined;

    const participants = await db
      .select()
      .from(schema.participants)
      .where(eq(schema.participants.billId, billId));

    return { bill, participants };
  }

  async getUserPaymentBills(userId: string): Promise<schema.PaymentBill[]> {
    return await db
      .select()
      .from(schema.paymentBills)
      .where(eq(schema.paymentBills.userId, userId))
      .orderBy(desc(schema.paymentBills.createdAt));
  }

  // Participant operations
  async getParticipantByPaymentLink(paymentLinkId: string): Promise<schema.Participant | undefined> {
    const result = await db
      .select()
      .from(schema.participants)
      .where(eq(schema.participants.paymentLinkId, paymentLinkId))
      .limit(1);
    return result[0];
  }

  async updateParticipantStatus(
    paymentLinkId: string,
    status: "paid" | "pending"
  ): Promise<schema.Participant | undefined> {
    const result = await db
      .update(schema.participants)
      .set({ status })
      .where(eq(schema.participants.paymentLinkId, paymentLinkId))
      .returning();
    return result[0];
  }

  async updateParticipantStripeSession(
    paymentLinkId: string,
    stripeSessionId: string
  ): Promise<schema.Participant | undefined> {
    const result = await db
      .update(schema.participants)
      .set({ stripeSessionId })
      .where(eq(schema.participants.paymentLinkId, paymentLinkId))
      .returning();
    return result[0];
  }

  async getParticipantByStripeSessionId(sessionId: string): Promise<schema.Participant | undefined> {
    const result = await db
      .select()
      .from(schema.participants)
      .where(eq(schema.participants.stripeSessionId, sessionId))
      .limit(1);
    return result[0];
  }

  async updateStripeConnectAccount(userId: string, accountId: string): Promise<void> {
    await db
      .update(schema.users)
      .set({ stripeConnectAccountId: accountId, updatedAt: new Date() })
      .where(eq(schema.users.id, userId));
  }

  async markStripeConnectOnboarded(userId: string): Promise<void> {
    await db
      .update(schema.users)
      .set({ stripeConnectOnboarded: true, updatedAt: new Date() })
      .where(eq(schema.users.id, userId));
  }
}

export const storage = new DbStorage();
