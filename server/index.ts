import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { runMigrations } from 'stripe-replit-sync';
import { getStripeSync } from "./stripeClient";
import { WebhookHandlers } from "./webhookHandlers";
import { getPublicBaseUrl } from "./env";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// Initialize Stripe schema and sync data on startup
async function initStripe() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required for Stripe integration');
  }

  try {
    console.log('Initializing Stripe schema...');
    await runMigrations({ 
      databaseUrl
    });
    console.log('Stripe schema ready');

    const stripeSync = await getStripeSync();

    const publicBaseUrl = getPublicBaseUrl();
    const skipManagedWebhook = process.env.STRIPE_SKIP_MANAGED_WEBHOOK === '1';

    if (skipManagedWebhook) {
      console.log('Skipping Stripe managed webhook (STRIPE_SKIP_MANAGED_WEBHOOK=1)');
    } else if (!publicBaseUrl) {
      console.warn(
        'No public base URL (BASE_URL or RAILWAY_PUBLIC_DOMAIN). ' +
          'Set BASE_URL and register Stripe webhooks manually, or set STRIPE_SKIP_MANAGED_WEBHOOK=1.',
      );
    } else {
      console.log('Setting up managed webhook...');
      const { webhook, uuid } = await stripeSync.findOrCreateManagedWebhook(
        `${publicBaseUrl}/api/stripe/webhook`,
        {
          enabled_events: ['*'],
          description: 'Managed webhook for Stripe sync',
        },
      );
      console.log(`Webhook configured: ${webhook.url} (UUID: ${uuid})`);
    }

    console.log('Syncing Stripe data...');
    stripeSync.syncBackfill()
      .then(() => {
        console.log('Stripe data synced');
      })
      .catch((err: Error) => {
        console.error('Error syncing Stripe data:', err);
      });
  } catch (error) {
    console.error('Failed to initialize Stripe:', error);
  }
}

// Register V2 thin-event webhook BEFORE express.json()
// Set STRIPE_WEBHOOK_SECRET_V2 env var or use Stripe CLI for local testing
app.post(
  '/api/stripe/webhook/v2',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const sig = req.headers['stripe-signature'] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET_V2;

    try {
      const { getUncachableStripeClient } = await import('./stripeClient');
      const stripe = await getUncachableStripeClient();

      let thinEvent: any;
      if (webhookSecret && sig) {
        // Verify signature when secret is configured (production / Stripe CLI)
        thinEvent = stripe.parseEventNotification(req.body.toString(), sig, webhookSecret);
      } else {
        // In dev without secret: parse JSON directly — DO NOT do this in production
        thinEvent = JSON.parse(req.body.toString());
      }

      // Fetch the full V2 event to get all data
      const event = await stripe.v2.core.events.retrieve(thinEvent.id);

      switch (event.type) {
        case 'v2.core.account[requirements].updated':
          console.log('Account requirements updated:', event.data);
          // TODO: Notify user that their account requirements have changed
          break;
        case 'v2.core.account[configuration.merchant].capability_status_updated':
          console.log('Merchant capability status updated:', event.data);
          break;
        case 'v2.core.account[configuration.customer].capability_status_updated':
          console.log('Customer capability status updated:', event.data);
          break;
        default:
          console.log('Unhandled V2 event type:', event.type);
      }

      return res.status(200).json({ received: true });
    } catch (error: any) {
      console.error('V2 webhook error:', error.message);
      return res.status(400).json({ error: 'Webhook processing error' });
    }
  }
);

// Register Stripe V1 sync webhook BEFORE express.json()
app.post(
  '/api/stripe/webhook/:uuid',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const signature = req.headers['stripe-signature'];

    if (!signature) {
      return res.status(400).json({ error: 'Missing stripe-signature' });
    }

    try {
      const sig = Array.isArray(signature) ? signature[0] : signature;

      if (!Buffer.isBuffer(req.body)) {
        const errorMsg = 'STRIPE WEBHOOK ERROR: req.body is not a Buffer. ' +
          'This means express.json() ran before this webhook route. ' +
          'FIX: Move this webhook route registration BEFORE app.use(express.json())';
        console.error(errorMsg);
        return res.status(500).json({ error: 'Webhook processing error' });
      }

      const { uuid } = req.params;
      await WebhookHandlers.processWebhook(req.body as Buffer, sig, uuid);

      res.status(200).json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error.message);
      res.status(400).json({ error: 'Webhook processing error' });
    }
  }
);

app.use(
  express.json({
    limit: '50mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false, limit: '50mb' }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  await initStripe();
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(port, "0.0.0.0", () => {
    log(`serving on port ${port}`);
  });
})();
