# GruPago - Bill Splitting App

## Overview

GruPago is a Mexico-focused bill-splitting application that enables users to scan restaurant receipts, assign items to participants, and collect payments via WhatsApp links. The app supports both card payments (via Stripe) and bank transfers (SPEI). Users can scan bills using OCR, distribute costs among friends, and send payment requests automatically through WhatsApp.

The application targets young adults (20-30 years old) in Mexico City and Monterrey who frequently split bills at restaurants and bars.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React 18 with TypeScript
- Vite as build tool and dev server
- Wouter for client-side routing
- TanStack Query (React Query) for server state management
- Tailwind CSS with custom design system

**Design System:**
- Neobrutalism aesthetic with bold borders and shadows
- Custom fonts: Space Grotesk (display) and DM Sans (body)
- Radix UI primitives for accessible components
- Mobile-first responsive design

**State Management:**
- React Context API for bill-splitting flow state (items, participants, tax, tip)
- TanStack Query for server-side data caching and synchronization
- Local state with useState/useEffect for UI interactions

**Routing Strategy:**
- Client-side routing with Wouter
- Special handling for payment links (`/p/:paymentLinkId`) and organizer view (`/organizer/:billId`)
- Conditional layout rendering (payment pages bypass main layout)

### Backend Architecture

**Technology Stack:**
- Node.js with Express
- TypeScript throughout
- Drizzle ORM for database interactions
- Neon serverless PostgreSQL

**API Design:**
- RESTful endpoints for CRUD operations
- Authenticated routes using Replit Auth (OpenID Connect)
- Session management with PostgreSQL-backed session store
- Webhook handling for Stripe events

**Authentication & Authorization:**
- Replit Auth integration with OpenID Connect/Passport
- Session-based authentication stored in PostgreSQL
- Protected routes using `isAuthenticated` middleware
- User profile stored with OAuth claims (sub, email, etc.)

**Bill Splitting Flow:**
1. User scans receipt → OCR extraction (mock data currently, Gemini integration planned)
2. Items assigned to participants via interactive UI
3. Payment bill created with unique payment links per participant
4. WhatsApp share functionality generates messages with payment URLs
5. Participants access payment page via unique link
6. Payment processed (Stripe or manual SPEI confirmation)
7. Organizer dashboard shows real-time payment status

### Data Architecture

**Database Schema (PostgreSQL via Drizzle):**

**Core Tables:**
- `users` - User profiles with payment preferences, Stripe customer IDs, Stripe Connect account IDs, and CLABE/bank details for SPEI
- `sessions` - Express session storage for Replit Auth
- `bills` - Scanned receipt data (title, beneficiary, creation date)
- `bill_items` - Individual items from receipt (name, price, quantity)
- `payment_bills` - Finalized bills ready for payment collection
- `participants` - People involved in a bill split with payment status
- `user_payment_methods` - Saved Stripe payment methods
- `transactions` - Historical record of all payments
- `user_groups` - Saved groups for quick participant assignment

**Key Relationships:**
- Users have many payment methods, transactions, groups, and payment bills
- Payment bills have many participants (one-to-many)
- Bill items can be assigned to multiple participants (many-to-many via assignedTo array)
- Each participant has a unique payment link ID for secure access

**Data Flow:**
- Scanned receipts → bill + bill_items
- Split assignment → payment_bill + participants with unique payment links
- Payment completion → transaction record + participant status update

### External Dependencies

**Payment Processing:**
- **Stripe** - Card payment processing with webhooks
  - Managed via `stripe-replit-sync` package for automatic schema sync
  - Webhook endpoint at `/api/stripe/webhook` with signature verification
  - Checkout session creation for card payments
  - Payment method tokenization and storage
  - In-app payment with saved cards (PaymentIntents off_session)
  - Stripe Connect (Standard accounts) for automatic payouts to bill creators
  - Webhook handler processes `checkout.session.completed` to auto-mark participants as paid
- **SPEI** - Dynamic bank transfer details
  - Bill creators configure CLABE/bank in profile
  - Payment page shows dynamic SPEI details from creator's profile
  - Unique payment reference generated per participant

**Database:**
- **Neon Serverless PostgreSQL** - Primary data store
  - Connection via `@neondatabase/serverless` with HTTP protocol
  - Drizzle ORM for type-safe queries
  - Migration management via Drizzle Kit

**Authentication:**
- **Replit Auth (OpenID Connect)** - User authentication
  - OAuth2 flow with Replit identity provider
  - Session stored in PostgreSQL via `connect-pg-simple`
  - Passport.js strategy for Express integration

**OCR/AI (Planned):**
- **Google Gemini API** - Receipt text extraction
  - Currently mocked with sample data
  - Integration scaffolded via `@google/genai` package

**UI Components:**
- **Radix UI** - Accessible component primitives
- **shadcn/ui** - Component library built on Radix
- **Lucide Icons** - Icon set

**Hosting:**
- **Replit Deployment** - Custom domain support (grupago.app)
- Vite plugins for Replit-specific features (dev banner, cartographer, error overlay)
- Custom meta image plugin for OpenGraph tags

**Third-Party Libraries:**
- `qrcode.react` - QR code generation for SPEI transfers
- `date-fns` - Date formatting utilities
- `nanoid` - Unique ID generation
- `zod` - Runtime schema validation