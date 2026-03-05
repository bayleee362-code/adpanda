# AdPanda — Replit Project Guide

## Overview

AdPanda is a full-stack local classified ads marketplace targeting the United Kingdom and Ireland (similar to Gumtree). Users can register, post adverts with up to 7 photos, browse/search listings, message sellers, save favourite ads, and manage their own listings via a dashboard. The platform includes optional paid promotion tiers (Featured, Urgent, Premium) integrated via Stripe.

**Key capabilities:**
- User registration, login, and JWT-based authentication
- Post, edit, delete, and mark ads as sold
- Browse and search ads by keyword, category, county, condition, and price range
- Image uploads (up to 7 per ad, stored as base64/URLs)
- Messaging between buyers and sellers, grouped by conversation
- Favourites/saved ads per user
- Ad promotion tiers with Stripe payment integration
- Seeded demo data on first run

---

## User Preferences

Preferred communication style: Simple, everyday language.

---

## System Architecture

### Monorepo Structure

The project uses a single repo with three main areas:
- `client/` — React frontend (Vite + TypeScript)
- `server/` — Express backend (Node.js + TypeScript)
- `shared/` — Shared TypeScript types and Drizzle schema used by both sides

This avoids duplication of types and keeps the database schema as the single source of truth.

### Frontend Architecture

- **Framework:** React 18 with TypeScript, bundled by Vite
- **Routing:** Wouter (lightweight client-side router)
- **State/Data fetching:** TanStack React Query v5 for server state; React Context (`AuthContext`) for auth state
- **UI Components:** shadcn/ui component library built on Radix UI primitives
- **Styling:** TailwindCSS with CSS custom properties for theming (light/dark mode support via `hsl()` variables)
- **Forms:** React Hook Form with Zod validation
- **Path aliases:** `@/` maps to `client/src/`, `@shared/` maps to `shared/`

**Key pages and routes:**
| Route | Page |
|---|---|
| `/` | HomePage |
| `/browse` | BrowsePage |
| `/ads/:id` | AdDetailPage |
| `/post-ad` | PostAdPage |
| `/edit-ad/:id` | EditAdPage |
| `/login` | LoginPage |
| `/register` | RegisterPage |
| `/dashboard` | DashboardPage |
| `/messages` | InboxPage |
| `/messages/:adId/:otherUserId` | ConversationPage |
| `/saved` | SavedPage |

### Backend Architecture

- **Framework:** Express.js (ESM, TypeScript via `tsx`)
- **Authentication:** JWT tokens stored in `localStorage` on the client; sent via `Authorization: Bearer <token>` header. `authMiddleware` validates tokens on protected routes.
- **Password hashing:** bcrypt (cost factor 10)
- **API structure:** RESTful JSON API under `/api/` prefix
- **File serving:** In development, Vite middleware handles the frontend. In production, the built static files are served from `dist/public/`
- **Build:** Custom build script (`script/build.ts`) runs Vite for the client and esbuild for the server, outputting to `dist/`

**Main API endpoints (in `server/routes.ts`):**
- `POST /api/auth/register` — Register
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user
- `GET /api/ads` — List/search ads (with query filters)
- `GET /api/ads/:id` — Get single ad
- `POST /api/ads` — Create ad (auth required)
- `PUT /api/ads/:id` — Update ad (auth required, owner only)
- `DELETE /api/ads/:id` — Delete ad (auth required, owner only)
- `PATCH /api/ads/:id/sold` — Mark as sold
- `POST /api/messages` — Send message
- `GET /api/messages` — List conversations
- `GET /api/messages/:adId/:otherUserId` — Get conversation thread
- `POST /api/favourites/:adId` — Toggle favourite
- `GET /api/favourites` — List favourites
- `GET /api/favourites/:adId/check` — Check if favourited
- `GET /api/dashboard/ads` — Current user's ads
- Stripe webhook and payment routes under `/api/stripe/`

### Data Storage

- **Database:** PostgreSQL via Drizzle ORM (`drizzle-orm/node-postgres`)
- **Schema file:** `shared/schema.ts` — defines all tables and Zod insert schemas
- **Migrations:** Drizzle Kit (`drizzle-kit push` / `migrations/` folder)
- **Connection:** `DATABASE_URL` environment variable (required)

**Database tables:**
- `users` — id (UUID), name, email, password (hashed), createdAt
- `ads` — id (UUID), userId (FK), title, description, price (decimal), category, condition, country, county, city, images (array), isFeatured, promotionType, isSold, expiresAt, createdAt
- `messages` — id, senderId (FK), receiverId (FK), adId (FK), body, createdAt
- `favourites` — userId (FK), adId (FK), composite key

**Shared constants (in `shared/schema.ts`):**
- `CATEGORIES` — 12 classified categories
- `CONDITIONS` — New / Like New / Good / Fair / Poor
- `UK_COUNTIES` — Full list of UK, Ireland, Scotland, and Wales counties
- `MAX_IMAGES_PER_AD = 7`

### Storage Layer Pattern

`server/storage.ts` exports a `DatabaseStorage` class implementing the `IStorage` interface. All route handlers call `storage.*` methods rather than querying the database directly, keeping business logic decoupled from routes.

### Seeding

`server/seed.ts` runs on startup and inserts demo users and ads if the users table is empty. Safe to leave in place — it won't re-seed if data already exists.

### Stripe Integration

- Stripe is integrated via `stripe-replit-sync` and `@replit/connectors-sdk`
- Keys are fetched dynamically from Replit Connectors (not hardcoded env vars)
- Webhook handler at `POST /api/stripe/webhook` processes events via `WebhookHandlers`
- Ad promotion tiers (Featured £3, Urgent £5, Premium £10) are defined in `PostAdPage` — payment flow links to Stripe Checkout

---

## External Dependencies

### Required Services
| Service | Purpose | Config |
|---|---|---|
| **PostgreSQL** | Primary database | `DATABASE_URL` env var |
| **Stripe** | Ad promotion payments | Replit Connectors or `STRIPE_SECRET_KEY` |

### Key npm Packages
| Package | Purpose |
|---|---|
| `drizzle-orm` + `pg` | ORM and PostgreSQL client |
| `drizzle-kit` | Schema migration tooling |
| `drizzle-zod` | Auto-generate Zod schemas from Drizzle tables |
| `express` | HTTP server |
| `jsonwebtoken` | JWT auth tokens |
| `bcrypt` | Password hashing |
| `stripe` | Stripe SDK |
| `stripe-replit-sync` | Stripe/Replit webhook sync |
| `@replit/connectors-sdk` | Replit Stripe connector credentials |
| `@tanstack/react-query` | Client-side data fetching and caching |
| `wouter` | Lightweight React router |
| `react-hook-form` + `zod` | Form handling and validation |
| `@hookform/resolvers` | Zod adapter for react-hook-form |
| `shadcn/ui` (Radix UI) | Accessible UI component primitives |
| `tailwindcss` | Utility-first CSS framework |
| `date-fns` | Date formatting |
| `lucide-react` | Icon library |
| `multer` | File upload middleware (available, used for images) |
| `nanoid` | Short unique ID generation |

### Replit-Specific Plugins (dev only)
- `@replit/vite-plugin-runtime-error-modal` — In-browser error overlay
- `@replit/vite-plugin-cartographer` — Replit file mapping
- `@replit/vite-plugin-dev-banner` — Dev mode banner

### Environment Variables Required
```
DATABASE_URL=postgresql://...   # PostgreSQL connection string
SESSION_SECRET=...              # JWT signing secret (falls back to hardcoded default)
REPLIT_CONNECTORS_HOSTNAME=...  # For Stripe connector (auto-set by Replit)
REPL_IDENTITY or WEB_REPL_RENEWAL  # For Replit auth token (auto-set)
```