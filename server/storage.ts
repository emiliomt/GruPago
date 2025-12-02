import { type User, type InsertUser, type Bill, type InsertBill, type BillItem, type InsertBillItem } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createBill(bill: InsertBill): Promise<Bill>;
  getBill(id: string): Promise<Bill | undefined>;
  addBillItems(items: InsertBillItem[]): Promise<BillItem[]>;
  getBillItems(billId: string): Promise<BillItem[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private bills: Map<string, Bill>;
  private billItems: Map<string, BillItem>;

  constructor() {
    this.users = new Map();
    this.bills = new Map();
    this.billItems = new Map();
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
}

export const storage = new MemStorage();
