import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertBillSchema, insertBillItemSchema, insertPaymentBillSchema, insertParticipantSchema, updateUserProfileSchema, insertUserGroupSchema } from "@shared/schema";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { setupAuth, isAuthenticated } from "./auth";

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
  // Setup authentication (OIDC — Replit Auth on Replit, or OIDC_* env on Railway)
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User profile endpoints
  app.put('/api/user/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profileData = updateUserProfileSchema.parse(req.body);
      const user = await storage.updateUserProfile(userId, profileData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid profile data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // User spending summary
  app.get('/api/user/summary', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const summary = await storage.getUserSpendingSummary(userId);
      res.json(summary);
    } catch (error) {
      console.error("Error fetching summary:", error);
      res.status(500).json({ message: "Failed to fetch summary" });
    }
  });

  // User transactions
  app.get('/api/user/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 50;
      const transactions = await storage.getUserTransactions(userId, limit);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // User payment methods
  app.get('/api/user/payment-methods', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const methods = await storage.getUserPaymentMethods(userId);
      res.json(methods);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ message: "Failed to fetch payment methods" });
    }
  });

  app.post('/api/user/payment-methods', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const stripe = await getUncachableStripeClient();
      
      // Create or get Stripe customer
      let stripeCustomerId = user.stripeCustomerId;
      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: user.email || undefined,
          name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || undefined,
          metadata: { userId },
        });
        stripeCustomerId = customer.id;
        await storage.updateStripeCustomerId(userId, stripeCustomerId);
      }

      // Create SetupIntent for saving card
      const setupIntent = await stripe.setupIntents.create({
        customer: stripeCustomerId,
        payment_method_types: ['card'],
        usage: 'off_session',
      });

      res.json({
        clientSecret: setupIntent.client_secret,
        stripeCustomerId,
      });
    } catch (error) {
      console.error("Error creating setup intent:", error);
      res.status(500).json({ message: "Failed to create setup intent" });
    }
  });

  app.post('/api/user/payment-methods/confirm', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { paymentMethodId, setAsDefault } = req.body;

      const stripe = await getUncachableStripeClient();
      const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);

      const method = await storage.addUserPaymentMethod({
        userId,
        stripePaymentMethodId: paymentMethodId,
        type: 'card',
        last4: paymentMethod.card?.last4 || null,
        brand: paymentMethod.card?.brand || null,
        isDefault: setAsDefault || false,
      });

      if (setAsDefault) {
        await storage.setDefaultPaymentMethod(method.id, userId);
      }

      res.json(method);
    } catch (error) {
      console.error("Error confirming payment method:", error);
      res.status(500).json({ message: "Failed to save payment method" });
    }
  });

  app.delete('/api/user/payment-methods/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      await storage.removeUserPaymentMethod(id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing payment method:", error);
      res.status(500).json({ message: "Failed to remove payment method" });
    }
  });

  app.put('/api/user/payment-methods/:id/default', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      await storage.setDefaultPaymentMethod(id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error setting default payment method:", error);
      res.status(500).json({ message: "Failed to set default payment method" });
    }
  });

  // User groups
  app.get('/api/user/groups', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const groups = await storage.getUserGroups(userId);
      res.json(groups);
    } catch (error) {
      console.error("Error fetching groups:", error);
      res.status(500).json({ message: "Failed to fetch groups" });
    }
  });

  app.post('/api/user/groups', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const groupData = insertUserGroupSchema.parse({ ...req.body, userId });
      const group = await storage.createUserGroup(groupData);
      res.json(group);
    } catch (error) {
      console.error("Error creating group:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid group data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create group" });
    }
  });

  app.delete('/api/user/groups/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      await storage.deleteUserGroup(id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting group:", error);
      res.status(500).json({ message: "Failed to delete group" });
    }
  });

  // User payment bills (history)
  app.get('/api/user/bills', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const bills = await storage.getUserPaymentBills(userId);
      res.json(bills);
    } catch (error) {
      console.error("Error fetching bills:", error);
      res.status(500).json({ message: "Failed to fetch bills" });
    }
  });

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

      // Get user ID if authenticated
      const userId = (req as any).user?.claims?.sub;

      const billData = insertBillSchema.parse({
        restaurantName: "Scanned Receipt",
        total: total.toString(),
        userId: userId || null,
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

  // Create payment bill with participants (now with user linking)
  app.post("/api/bills", async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      const { title, beneficiaryName, participants } = req.body;

      const validUserId = userId && userId.length > 0 ? userId : null;
      const billData = insertPaymentBillSchema.parse({
        title,
        beneficiaryName,
        ...(validUserId ? { userId: validUserId } : {}),
      });

      const participantsData = participants.map((p: any) =>
        insertParticipantSchema.parse({
          name: p.name,
          amount: Math.round(p.amount * 100),
          status: "pending",
          paymentLinkId: Math.random().toString(36).substring(2, 11),
          billId: "",
        })
      );

      const bill = await storage.createPaymentBill(billData, participantsData);

      // Create transaction record if user is authenticated
      if (userId) {
        const totalAmount = participantsData.reduce((sum: number, p: any) => sum + p.amount, 0);
        await storage.createTransaction({
          userId,
          type: "bill_created",
          amount: totalAmount,
          description: title,
          location: beneficiaryName,
          relatedBillId: bill.id,
          status: "completed",
        });
      }

      const result = await storage.getPaymentBillWithParticipants(bill.id);

      return res.json({
        billId: bill.id,
        ...result,
      });
    } catch (error) {
      console.error("Error creating bill:", error);
      return res.status(500).json({ error: "Failed to create bill" });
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

      const totalAmount = participants.reduce((sum, p) => sum + p.amount, 0) / 100;
      const totalCollected = participants
        .filter(p => p.status === 'paid')
        .reduce((sum, p) => sum + p.amount, 0) / 100;
      const paidCount = participants.filter(p => p.status === 'paid').length;

      return res.json({
        billTitle: bill.title,
        beneficiaryName: bill.beneficiaryName,
        totalAmount,
        totalCollected,
        paidCount,
        totalParticipants: participants.length,
        participants: participants.map(p => ({
          id: p.id,
          name: p.name,
          amount: p.amount / 100,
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

      let speiDetails = null;
      if (bill.userId) {
        const billCreator = await storage.getUser(bill.userId);
        if (billCreator?.clabe) {
          const dateStr = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: '2-digit' }).replace(/\//g, '');
          const shortName = participant.name.split(' ')[0].toUpperCase().substring(0, 4);
          const reference = `GP-${dateStr}-${shortName}-${paymentLinkId.substring(0, 4).toUpperCase()}`;
          speiDetails = {
            clabe: billCreator.clabe,
            bankName: billCreator.bankName || 'Banco',
            beneficiaryName: bill.beneficiaryName,
            reference,
          };
        }
      }

      return res.json({
        participantName: participant.name,
        amount: participant.amount / 100,
        beneficiaryName: bill.beneficiaryName,
        concept: bill.title,
        status: participant.status,
        paymentLinkId,
        speiDetails,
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
      const stripe = await getUncachableStripeClient();

      const sessionParams: any = {
        mode: "payment",
        customer_email: `${participant.name.toLowerCase().replace(/\s+/g, '')}@grupago.local`,
        line_items: [
          {
            price_data: {
              currency: "mxn",
              product_data: {
                name: `Payment for: ${bill.title}`,
                description: `Payee: ${bill.beneficiaryName}`,
              },
              unit_amount: participant.amount,
            },
            quantity: 1,
          },
        ],
        success_url: `${baseUrl}/p/${paymentLinkId}?success=1`,
        cancel_url: `${baseUrl}/p/${paymentLinkId}?canceled=1`,
        metadata: {
          paymentLinkId: paymentLinkId,
        },
      };

      if (bill.userId) {
        const billCreator = await storage.getUser(bill.userId);
        if (billCreator?.stripeConnectAccountId && billCreator?.stripeConnectOnboarded) {
          const applicationFee = Math.round(participant.amount * 0.05);
          sessionParams.payment_intent_data = {
            application_fee_amount: applicationFee,
            transfer_data: {
              destination: billCreator.stripeConnectAccountId,
            },
          };
        }
      }

      const session = await stripe.checkout.sessions.create(sessionParams);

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

  app.post("/api/pay/saved-card/:paymentLinkId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { paymentLinkId } = req.params;
      const { paymentMethodId } = req.body;

      const participant = await storage.getParticipantByPaymentLink(paymentLinkId);
      if (!participant) {
        return res.status(404).json({ error: "Payment link not found" });
      }

      if (participant.status === 'paid') {
        return res.status(400).json({ error: "Already paid" });
      }

      const bill = await storage.getPaymentBill(participant.billId);
      if (!bill) {
        return res.status(404).json({ error: "Bill not found" });
      }

      const user = await storage.getUser(userId);
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ error: "No Stripe customer found. Please add a payment method first." });
      }

      let pmId = paymentMethodId;
      if (!pmId) {
        const methods = await storage.getUserPaymentMethods(userId);
        const defaultMethod = methods.find(m => m.isDefault) || methods[0];
        if (!defaultMethod) {
          return res.status(400).json({ error: "No saved payment method found" });
        }
        pmId = defaultMethod.stripePaymentMethodId;
      }

      const stripe = await getUncachableStripeClient();

      const paymentIntentParams: any = {
        amount: participant.amount,
        currency: 'mxn',
        customer: user.stripeCustomerId,
        payment_method: pmId,
        off_session: true,
        confirm: true,
        metadata: {
          paymentLinkId,
          participantName: participant.name,
          billTitle: bill.title,
        },
      };

      if (bill.userId) {
        const billCreator = await storage.getUser(bill.userId);
        if (billCreator?.stripeConnectAccountId && billCreator?.stripeConnectOnboarded) {
          const applicationFee = Math.round(participant.amount * 0.05);
          paymentIntentParams.application_fee_amount = applicationFee;
          paymentIntentParams.transfer_data = {
            destination: billCreator.stripeConnectAccountId,
          };
        }
      }

      const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

      if (paymentIntent.status === 'succeeded') {
        await storage.updateParticipantStatus(paymentLinkId, 'paid');

        if (bill.userId) {
          await storage.createTransaction({
            userId: bill.userId,
            type: 'payment_received',
            amount: participant.amount,
            description: `Payment from ${participant.name} for ${bill.title}`,
            relatedBillId: bill.id,
            paymentMethod: 'card',
            status: 'completed',
          });
        }

        await storage.createTransaction({
          userId,
          type: 'bill_paid',
          amount: participant.amount,
          description: `Paid for ${bill.title}`,
          relatedBillId: bill.id,
          paymentMethod: 'card',
          status: 'completed',
        });

        return res.json({ success: true, status: 'paid' });
      }

      return res.status(400).json({ error: "Payment requires additional action", status: paymentIntent.status });
    } catch (error: any) {
      console.error("Error charging saved card:", error);
      if (error.code === 'authentication_required') {
        return res.status(402).json({ error: "Card requires authentication. Please use checkout instead." });
      }
      return res.status(500).json({ error: "Failed to process payment" });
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

  app.get("/api/stripe/config", async (_req, res) => {
    try {
      const publishableKey = await getStripePublishableKey();
      return res.json({ publishableKey });
    } catch (error) {
      console.error("Error fetching Stripe config:", error);
      return res.status(500).json({ error: "Failed to fetch Stripe config" });
    }
  });

  // --- Stripe Connect V2: Onboarding via Account Links (redirect flow) ---
  app.post("/api/stripe/connect/onboard", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ error: "User not found" });

      const stripe = await getUncachableStripeClient();
      const baseUrl = process.env.BASE_URL || `https://${req.get("host")}`;

      let accountId = user.stripeConnectAccountId;
      if (!accountId) {
        // Create a V2 Connected Account — do NOT pass type at top level
        const account = await (stripe as any).v2.core.accounts.create({
          display_name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || 'Account',
          contact_email: user.email || undefined,
          identity: { country: 'us' },
          dashboard: 'full',
          defaults: {
            responsibilities: {
              fees_collector: 'stripe',
              losses_collector: 'stripe',
            },
          },
          configuration: {
            customer: {},
            merchant: {
              capabilities: {
                card_payments: { requested: true },
              },
            },
          },
        });
        accountId = account.id;
        await storage.updateStripeConnectAccount(userId, accountId);
      }

      // V2 Account Links — user is redirected to Stripe to complete onboarding
      const accountLink = await (stripe as any).v2.core.accountLinks.create({
        account: accountId,
        use_case: {
          type: 'account_onboarding',
          account_onboarding: {
            configurations: ['merchant', 'customer'],
            refresh_url: `${baseUrl}/profile?connect=refresh`,
            return_url: `${baseUrl}/profile?connect=complete&accountId=${accountId}`,
          },
        },
      });

      return res.json({ url: accountLink.url });
    } catch (error: any) {
      console.error("Error creating Connect onboarding:", error);
      if (error?.message?.includes("signed up for Connect")) {
        return res.status(503).json({ error: "Stripe Connect is not enabled on this account.", code: "CONNECT_NOT_ENABLED" });
      }
      return res.status(500).json({ error: "Failed to create onboarding link", detail: error?.message });
    }
  });

  // --- Stripe Connect V2: Account Status ---
  app.get("/api/stripe/connect/status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ error: "User not found" });

      if (!user.stripeConnectAccountId) {
        return res.json({ connected: false, onboarded: false });
      }

      const stripe = await getUncachableStripeClient();

      // Use V2 account retrieve with merchant config and requirements included
      const account = await (stripe as any).v2.core.accounts.retrieve(
        user.stripeConnectAccountId,
        { include: ['configuration.merchant', 'requirements'] }
      );

      const readyToProcessPayments =
        account?.configuration?.merchant?.capabilities?.card_payments?.status === 'active';
      const requirementsStatus = account?.requirements?.summary?.minimum_deadline?.status;
      const onboardingComplete =
        requirementsStatus !== 'currently_due' && requirementsStatus !== 'past_due';

      const isOnboarded = readyToProcessPayments && onboardingComplete;
      if (isOnboarded && !user.stripeConnectOnboarded) {
        await storage.markStripeConnectOnboarded(userId);
      }

      return res.json({
        connected: true,
        onboarded: isOnboarded,
        readyToProcessPayments,
        requirementsStatus,
        accountId: user.stripeConnectAccountId,
      });
    } catch (error) {
      console.error("Error fetching Connect status:", error);
      return res.status(500).json({ error: "Failed to fetch Connect status" });
    }
  });

  // --- Products: Create product on connected account ---
  app.post("/api/stripe/connect/products", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user?.stripeConnectAccountId) {
        return res.status(400).json({ error: "No connected Stripe account found" });
      }

      const { name, description, priceInCents, currency = 'mxn' } = req.body;
      if (!name || !priceInCents) {
        return res.status(400).json({ error: "name and priceInCents are required" });
      }

      const stripe = await getUncachableStripeClient();

      // Create product on the connected account using Stripe-Account header
      const product = await stripe.products.create(
        {
          name,
          description: description || undefined,
          default_price_data: {
            unit_amount: Math.round(priceInCents),
            currency,
          },
        },
        { stripeAccount: user.stripeConnectAccountId }
      );

      return res.json(product);
    } catch (error: any) {
      console.error("Error creating product:", error);
      return res.status(500).json({ error: "Failed to create product", detail: error?.message });
    }
  });

  // --- Products: List products on connected account ---
  app.get("/api/stripe/connect/products", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user?.stripeConnectAccountId) {
        return res.json([]);
      }

      const stripe = await getUncachableStripeClient();

      const products = await stripe.products.list(
        { limit: 20, active: true, expand: ['data.default_price'] },
        { stripeAccount: user.stripeConnectAccountId }
      );

      return res.json(products.data);
    } catch (error: any) {
      console.error("Error listing products:", error);
      return res.status(500).json({ error: "Failed to list products" });
    }
  });

  // --- Products: Delete product on connected account ---
  app.delete("/api/stripe/connect/products/:productId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user?.stripeConnectAccountId) {
        return res.status(400).json({ error: "No connected Stripe account" });
      }

      const stripe = await getUncachableStripeClient();
      await stripe.products.update(
        req.params.productId,
        { active: false },
        { stripeAccount: user.stripeConnectAccountId }
      );

      return res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting product:", error);
      return res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // --- Storefront: Public product listing for a connected account ---
  // NOTE: In production, use a slug or custom identifier instead of the raw accountId in the URL
  app.get("/api/storefront/:accountId/products", async (req, res) => {
    try {
      const { accountId } = req.params;
      const stripe = await getUncachableStripeClient();

      const products = await stripe.products.list(
        { limit: 20, active: true, expand: ['data.default_price'] },
        { stripeAccount: accountId }
      );

      return res.json(products.data);
    } catch (error: any) {
      console.error("Error fetching storefront products:", error);
      return res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  // --- Storefront: Create a Stripe Checkout session for a product (direct charge) ---
  app.post("/api/storefront/:accountId/checkout", async (req, res) => {
    try {
      const { accountId } = req.params;
      const { priceId, unitAmount } = req.body;
      if (!priceId) return res.status(400).json({ error: "priceId is required" });

      const stripe = await getUncachableStripeClient();
      const baseUrl = process.env.BASE_URL || `https://${req.get("host")}`;

      // Direct charge with a platform application fee (5%)
      const applicationFee = unitAmount ? Math.round(unitAmount * 0.05) : 50;

      const session = await stripe.checkout.sessions.create(
        {
          line_items: [{ price: priceId, quantity: 1 }],
          payment_intent_data: {
            // Platform collects 5% application fee on each transaction
            application_fee_amount: applicationFee,
          },
          mode: 'payment',
          success_url: `${baseUrl}/storefront/${accountId}?success=true&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${baseUrl}/storefront/${accountId}?cancelled=true`,
        },
        { stripeAccount: accountId }
      );

      return res.json({ url: session.url });
    } catch (error: any) {
      console.error("Error creating checkout session:", error);
      return res.status(500).json({ error: "Failed to create checkout session", detail: error?.message });
    }
  });

  return httpServer;
}
