# GruPago

Group trips, dinners, and shared expenses create the same problem: someone floats the cost, everyone agrees to pay them back, and then nothing happens. Splitwise tells you who owes what. GruPago tracks the split and moves the money.

## What it does

- Create a group and add participants
- Log shared expenses and define how costs split (equal, percentage, or custom)
- Calculate net balances across the group
- Collect payments via Stripe (cards) or SPEI bank transfer details
- Share payment links over WhatsApp

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind, Wouter, TanStack Query
- **Backend:** Node.js, Express, Drizzle ORM
- **Database:** PostgreSQL (Neon-compatible; Railway Postgres supported)
- **Payments:** Stripe (+ Stripe Connect)
- **Auth:** OpenID Connect (Replit Auth on Replit; any OIDC provider on Railway)

## Deploy on Railway

See **[RAILWAY.md](./RAILWAY.md)** for step-by-step deployment, environment variables, OIDC setup, and custom domains.

Quick summary:

1. Connect the GitHub repo in Railway.
2. Add a PostgreSQL database and reference `DATABASE_URL`.
3. Set `SESSION_SECRET`, Stripe keys, and `OIDC_*` variables (see `.env.example`).
4. Set `BASE_URL` to your public URL (custom domain or Railway URL).

## Local development

```bash
git clone https://github.com/emiliomt/GruPago.git
cd GruPago
cp .env.example .env
# Edit .env with your database, Stripe, and OIDC credentials
npm install
npm run db:push
npm run dev
```

The app serves API and client on `http://localhost:5000` by default (`PORT`).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server (API + Vite HMR) |
| `npm run build` | Production build (client + server bundle) |
| `npm run start` | Run production build |
| `npm run db:push` | Push Drizzle schema to the database |
| `npm run check` | TypeScript check |

## Built by

Emilio Montemayor — [github.com/emiliomt](https://github.com/emiliomt)
