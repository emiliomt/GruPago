import { type User, type InsertUser, type Bill, type InsertBill, type BillItem, type InsertBillItem, type Participant, type PaymentBill } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createBill(bill: InsertBill): Promise<Bill>;
  getBill(id: string): Promise<Bill | undefined>;
  addBillItems(items: InsertBillItem[]): Promise<BillItem[]>;
  getBillItems(billId: string): Promise<BillItem[]>;
  getPaymentBill(billId: string): Promise<PaymentBill | undefined>;
  createPaymentBill(bill: PaymentBill): Promise<PaymentBill>;
  getParticipantByPaymentLink(paymentLinkId: string): Promise<Participant | undefined>;
  updateParticipantStatus(paymentLinkId: string, status: "paid" | "pending"): Promise<Participant | undefined>;
  getAllPaymentBills(): Promise<PaymentBill[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private bills: Map<string, Bill>;
  private billItems: Map<string, BillItem>;
  private paymentBills: Map<string, PaymentBill>;
  private paymentLinkMap: Map<string, { billId: string; participantId: string }>;

  constructor() {
    this.users = new Map();
    this.bills = new Map();
    this.billItems = new Map();
    this.paymentBills = new Map();
    this.paymentLinkMap = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createBill(insertBill: InsertBill): Promise<Bill> {
    const id = randomUUID();
    const bill: Bill = {
      ...insertBill,
      id,
      userId: null,
      createdAt: new Date().toISOString(),
    };
    this.bills.set(id, bill);
    return bill;
  }

  async getBill(id: string): Promise<Bill | undefined> {
    return this.bills.get(id);
  }

  async addBillItems(items: InsertBillItem[]): Promise<BillItem[]> {
    const result: BillItem[] = [];
    for (const item of items) {
      const id = randomUUID();
      const billItem: BillItem = { ...item, id, quantity: item.quantity || 1 };
      this.billItems.set(id, billItem);
      result.push(billItem);
    }
    return result;
  }

  async getBillItems(billId: string): Promise<BillItem[]> {
    return Array.from(this.billItems.values()).filter(
      (item) => item.billId === billId,
    );
  }

  async getPaymentBill(billId: string): Promise<PaymentBill | undefined> {
    return this.paymentBills.get(billId);
  }

  async createPaymentBill(bill: PaymentBill): Promise<PaymentBill> {
    this.paymentBills.set(bill.id, bill);
    for (const participant of bill.participants) {
      this.paymentLinkMap.set(participant.paymentLinkId, {
        billId: bill.id,
        participantId: participant.id,
      });
    }
    return bill;
  }

  async getParticipantByPaymentLink(paymentLinkId: string): Promise<Participant | undefined> {
    const mapping = this.paymentLinkMap.get(paymentLinkId);
    if (!mapping) return undefined;

    const bill = this.paymentBills.get(mapping.billId);
    if (!bill) return undefined;

    return bill.participants.find(p => p.id === mapping.participantId);
  }

  async updateParticipantStatus(paymentLinkId: string, status: "paid" | "pending"): Promise<Participant | undefined> {
    const mapping = this.paymentLinkMap.get(paymentLinkId);
    if (!mapping) return undefined;

    const bill = this.paymentBills.get(mapping.billId);
    if (!bill) return undefined;

    const participant = bill.participants.find(p => p.id === mapping.participantId);
    if (!participant) return undefined;

    participant.status = status;
    return participant;
  }

  async getAllPaymentBills(): Promise<PaymentBill[]> {
    return Array.from(this.paymentBills.values());
  }
}

export const storage = new MemStorage();

// Seed sample data
async function seedPaymentData() {
  const billId = randomUUID();
  const sampleBill: PaymentBill = {
    id: billId,
    title: "Cuenta Bar X – 30/11/25",
    beneficiaryName: "Emilio",
    createdAt: new Date(),
    participants: [
      {
        id: randomUUID(),
        name: "Juan",
        amount: 430,
        status: "pending",
        paymentLinkId: randomUUID(),
      },
      {
        id: randomUUID(),
        name: "María",
        amount: 430,
        status: "pending",
        paymentLinkId: randomUUID(),
      },
    ],
  };

  await storage.createPaymentBill(sampleBill);
}

seedPaymentData().catch(err => console.error("Failed to seed data:", err));
