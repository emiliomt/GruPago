import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertBillSchema, insertBillItemSchema, insertPaymentBillSchema, insertParticipantSchema } from "@shared/schema";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-11-17.clover",
});

async function extractItemsFromImage(base64Image: string): Promise<any[]> {
  try {
    const mockItems = [
      { name: "Tacos al Pastor", quantity: 2, price: 85 },
      { name: "Guacamole", quantity: 1, price: 120 },
      { name: "Cerveza Modelo", quantity: 4, price: 45 },
      { name: "Queso Fundido", quantity: 1, price: 95 },
      { name: "Agua de Horchata", quantity: 2, price: 35 },
    ];

    console.log("Using mock items for OCR (Gemini API integration in progress)");
    return mockItems;
  } catch (error) {
    console.error("Extract items error:", error);
    throw error;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Receipt scanning endpoint
  app.post("/api/scan", async (req, res) => {
    try {
      const { image } = req.body;

      if (!image) {
        return res.status(400).json({ error: "No image provided" });
      }

      let base64Image = image;
      if (image.startsWith("data:image")) {
        base64Image = image.split(",")[1];
      }

      const extractedItems = await extractItemsFromImage(base64Image);

      if (!extractedItems || extractedItems.length === 0) {
        return res.status(400).json({ error: "Could not extract items from receipt" });
      }

      const total = extractedItems.reduce((sum: number, item: any) => {
        return sum + (item.price * item.quantity);
      }, 0);

      const billData = insertBillSchema.parse({
        restaurantName: "Scanned Receipt",
        total: total.toString(),
      });

      const bill = await storage.createBill(billData);

      const billItemsData = extractedItems.map((item: any) =>
        insertBillItemSchema.parse({
          billId: bill.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price.toString(),
        })
      );

      await storage.addBillItems(billItemsData);

      const formattedItems = extractedItems.map((item: any, index: number) => ({
        id: index.toString(),
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        assignedTo: [],
      }));

      return res.json({
        success: true,
        items: formattedItems,
        total: total,
        billId: bill.id,
      });
    } catch (error) {
      console.error("Scan error:", error);
      return res.status(500).json({
        error: "Failed to process receipt",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Payment Link endpoints
  app.get("/api/bill/:billId/summary", async (req, res) => {
    try {
      const { billId } = req.params;
      const result = await storage.getPaymentBillWithParticipants(billId);

      if (!result) {
        return res.status(404).json({ error: "Bill not found" });
      }

      const { bill, participants } = result;

      return res.json({
        billTitle: bill.title,
        beneficiaryName: bill.beneficiaryName,
        participants: participants.map(p => ({
          id: p.id,
          name: p.name,
          amount: p.amount / 100, // Convert from cents to decimal
          status: p.status,
          paymentLinkId: p.paymentLinkId,
        })),
      });
    } catch (error) {
      console.error("Error fetching bill summary:", error);
      return res.status(500).json({ error: "Failed to fetch bill" });
    }
  });

  app.get("/api/payment-link/:paymentLinkId", async (req, res) => {
    try {
      const { paymentLinkId } = req.params;
      const participant = await storage.getParticipantByPaymentLink(paymentLinkId);

      if (!participant) {
        return res.status(404).json({ error: "Payment link not found" });
      }

      const bill = await storage.getPaymentBill(participant.billId);

      if (!bill) {
        return res.status(404).json({ error: "Bill not found" });
      }

      return res.json({
        participantName: participant.name,
        amount: participant.amount / 100, // Convert from cents to decimal
        beneficiaryName: bill.beneficiaryName,
        concept: bill.title,
        status: participant.status,
        paymentLinkId,
      });
    } catch (error) {
      console.error("Error fetching payment link:", error);
      return res.status(500).json({ error: "Failed to fetch payment link" });
    }
  });

  app.post("/api/pay/card/:paymentLinkId", async (req, res) => {
    try {
      const { paymentLinkId } = req.params;
      const participant = await storage.getParticipantByPaymentLink(paymentLinkId);

      if (!participant) {
        return res.status(404).json({ error: "Payment link not found" });
      }

      const bill = await storage.getPaymentBill(participant.billId);
      if (!bill) {
        return res.status(404).json({ error: "Bill not found" });
      }

      const baseUrl = process.env.BASE_URL || `https://${req.get("host")}`;

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: `${participant.name.toLowerCase()}@groupago.local`,
        line_items: [
          {
            price_data: {
              currency: "mxn",
              product_data: {
                name: `Payment for: ${bill.title}`,
                description: `Payee: ${bill.beneficiaryName}`,
              },
              unit_amount: participant.amount, // Already in cents
            },
            quantity: 1,
          },
        ],
        success_url: `${baseUrl}/p/${paymentLinkId}?success=1`,
        cancel_url: `${baseUrl}/p/${paymentLinkId}?canceled=1`,
        metadata: {
          paymentLinkId: paymentLinkId,
        },
      });

      // Store the Stripe session ID
      if (session.id) {
        await storage.updateParticipantStripeSession(paymentLinkId, session.id);
      }

      return res.json({
        checkoutUrl: session.url,
      });
    } catch (error) {
      console.error("Error creating Stripe session:", error);
      return res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  app.post("/api/pay/transfer/:paymentLinkId/confirm", async (req, res) => {
    try {
      const { paymentLinkId } = req.params;
      const participant = await storage.updateParticipantStatus(paymentLinkId, "paid");

      if (!participant) {
        return res.status(404).json({ error: "Payment link not found" });
      }

      return res.json({
        success: true,
        status: "paid",
        message: "Transfer registered. Thank you!",
        participant: {
          name: participant.name,
          amount: participant.amount / 100,
          status: participant.status,
        },
      });
    } catch (error) {
      console.error("Error confirming transfer:", error);
      return res.status(500).json({ error: "Failed to confirm transfer" });
    }
  });

  // Stripe webhook endpoint
  app.post("/webhooks/stripe", async (req, res) => {
    const sig = req.headers["stripe-signature"] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.warn("STRIPE_WEBHOOK_SECRET not configured");
      return res.status(400).json({ error: "Webhook secret not configured" });
    }

    try {
      const event = stripe.webhooks.constructEvent(
        req.rawBody as Buffer,
        sig,
        webhookSecret
      );

      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        const paymentLinkId = session.metadata?.paymentLinkId;

        if (paymentLinkId) {
          const participant = await storage.getParticipantByPaymentLink(paymentLinkId);
          if (participant) {
            await storage.updateParticipantStatus(paymentLinkId, "paid");
            console.log(`Payment marked as paid for participant: ${paymentLinkId}`);
          }
        }
      }

      return res.json({ received: true });
    } catch (error) {
      console.error("Webhook error:", error);
      return res.status(400).json({ error: "Invalid webhook signature" });
    }
  });

  return httpServer;
}
