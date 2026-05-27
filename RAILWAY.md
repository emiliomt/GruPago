# Deploying GruPago on Railway

This app was originally built for Replit. These steps deploy the same stack (Node, Express, React, PostgreSQL, Stripe) on [Railway](https://railway.com).

## 1. Create the project

1. Push this repository to GitHub (if it is not already).
2. In Railway: **New Project** → **Deploy from GitHub repo** → select this repo.
3. Railway reads `railway.toml` for build/start commands and a pre-deploy schema push.

## 2. Add PostgreSQL

1. In the project, click **+ New** → **Database** → **PostgreSQL**.
2. Open the web service → **Variables** → **Add Reference** → link `DATABASE_URL` from the Postgres service.

The deploy hook runs `npm run db:push:ci` to apply Drizzle schema. Stripe-related tables are created on first boot via `stripe-replit-sync` migrations.

## 3. Configure environment variables

Copy from `.env.example` and set these on the **web service** (not only locally):

| Variable | Required | Notes |
|----------|----------|--------|
| `DATABASE_URL` | Yes | Reference from Postgres plugin |
| `SESSION_SECRET` | Yes | Long random string |
| `STRIPE_SECRET_KEY` | Yes | From [Stripe Dashboard](https://dashboard.stripe.com/apikeys) |
| `STRIPE_PUBLISHABLE_KEY` | Yes | Same dashboard |
| `OIDC_ISSUER_URL` | Yes | Your OIDC provider issuer (Auth0, Clerk, etc.) |
| `OIDC_CLIENT_ID` | Yes | OAuth client ID |
| `OIDC_CLIENT_SECRET` | Yes | OAuth client secret |
| `BASE_URL` | Recommended | e.g. `https://grupago.app` — used for Stripe webhooks and share links |
| `STRIPE_WEBHOOK_SECRET_V2` | Optional | For Stripe v2 thin events at `/api/stripe/webhook/v2` |

Railway sets automatically:

- `PORT` — HTTP listen port
- `RAILWAY_PUBLIC_DOMAIN` — default `*.up.railway.app` host (used if `BASE_URL` is unset)

### Authentication (important)

**Replit Auth only works on Replit.** On Railway you must use a standard OpenID Connect provider:

1. Create an OAuth/OIDC application (Auth0, Clerk, Google, etc.).
2. Set **redirect URI** to `https://<your-domain>/api/callback`.
3. Set `OIDC_ISSUER_URL`, `OIDC_CLIENT_ID`, and `OIDC_CLIENT_SECRET` in Railway.

### Custom domain (e.g. grupago.app)

1. Railway service → **Settings** → **Networking** → add custom domain.
2. Point DNS (CNAME) to Railway as instructed.
3. Set `BASE_URL=https://grupago.app` so OAuth callbacks, Stripe webhooks, and WhatsApp payment links use the correct host.

## 4. Stripe webhooks

On startup the app tries to register a **managed** Stripe sync webhook at:

`{BASE_URL}/api/stripe/webhook/{uuid}`

If you prefer manual setup in the Stripe Dashboard:

1. Set `STRIPE_SKIP_MANAGED_WEBHOOK=1`.
2. Add endpoints for your public URL (see `server/index.ts` for paths).

Also configure [Stripe Connect](https://stripe.com/docs/connect) redirect URLs to your `BASE_URL` if you use Connect onboarding.

## 5. Deploy

Railway builds with `npm run build` and starts with `npm run start`. The server listens on `process.env.PORT` and serves the built React app in production.

Check deploy logs for:

- `Stripe schema ready`
- `serving on port <PORT>`

## Local development (without Replit)

```bash
cp .env.example .env
# Fill in DATABASE_URL, SESSION_SECRET, Stripe keys, and OIDC_* values
npm install
npm run db:push
npm run dev
```

## Replit vs Railway

| Feature | Replit | Railway |
|---------|--------|---------|
| Stripe keys | Replit Stripe integration | `STRIPE_*` env vars |
| Auth | Replit OIDC (`REPL_ID`) | `OIDC_*` env vars |
| Public URL | `REPLIT_DOMAINS` | `BASE_URL` / `RAILWAY_PUBLIC_DOMAIN` |
| Config file | `.replit` | `railway.toml` |

The codebase supports both: Replit-specific behavior activates only when `REPL_ID` is set.
