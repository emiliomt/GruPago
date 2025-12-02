import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@shared/schema";
import { eq } from "drizzle-orm";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const sql = neon(databaseUrl);
const db = drizzle(sql, { schema });

export interface IStorage {
  // User operations
  getUser(id: string): Promise<schema.User | undefined>;
  getUserByUsername(username: string): Promise<schema.User | undefined>;
  createUser(user: schema.InsertUser): Promise<schema.User>;

  // Bill operations
  createBill(bill: schema.InsertBill): Promise<schema.Bill>;
  getBill(id: string): Promise<schema.Bill | undefined>;
  addBillItems(items: schema.InsertBillItem[]): Promise<schema.BillItem[]>;
  getBillItems(billId: string): Promise<schema.BillItem[]>;

  // Payment bill operations
  createPaymentBill(bill: schema.InsertPaymentBill, participants: schema.InsertParticipant[]): Promise<schema.PaymentBill>;
  getPaymentBill(billId: string): Promise<schema.PaymentBill | undefined>;
  getPaymentBillWithParticipants(billId: string): Promise<{ bill: schema.PaymentBill; participants: schema.Participant[] } | undefined>;

  // Participant operations
  getParticipantByPaymentLink(paymentLinkId: string): Promise<schema.Participant | undefined>;
  updateParticipantStatus(paymentLinkId: string, status: "paid" | "pending"): Promise<schema.Participant | undefined>;
  updateParticipantStripeSession(paymentLinkId: string, stripeSessionId: string): Promise<schema.Participant | undefined>;
  getParticipantByStripeSessionId(sessionId: string): Promise<schema.Participant | undefined>;
}

class DbStorage implements IStorage {
  async getUser(id: string): Promise<schema.User | undefined> {
    const result = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, id))
      .limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<schema.User | undefined> {
    const result = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.username, username))
      .limit(1);
    return result[0];
  }

  async createUser(insertUser: schema.InsertUser): Promise<schema.User> {
    const result = await db
      .insert(schema.users)
      .values(insertUser)
      .returning();
    return result[0];
  }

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

  async createPaymentBill(
    bill: schema.InsertPaymentBill,
    participants: schema.InsertParticipant[]
  ): Promise<schema.PaymentBill> {
    const result = await db
      .insert(schema.paymentBills)
      .values(bill)
      .returning();
    const paymentBill = result[0];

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
}

export const storage = new DbStorage();

// Seed sample data
async function seedPaymentData() {
  try {
    const existingBills = await db
      .select()
      .from(schema.paymentBills)
      .limit(1);

    if (existingBills.length > 0) {
      console.log("Payment bill already exists, skipping seed");
      return;
    }

    const billResult = await storage.createPaymentBill(
      {
        title: "Cena del sábado – 30/11/25",
        beneficiaryName: "Emilio",
      },
      [
        {
          name: "Santiago",
          amount: 31500,
          status: "pending",
          paymentLinkId: "gabj31",
          billId: "",
        } as any,
        {
          name: "María",
          amount: 31500,
          status: "pending",
          paymentLinkId: "xyz123",
          billId: "",
        } as any,
      ]
    );

    console.log("Seeded sample payment bill:", billResult.id);
  } catch (error) {
    console.error("Failed to seed data:", error);
  }
}

seedPaymentData();
