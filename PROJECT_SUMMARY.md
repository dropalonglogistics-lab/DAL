# Drop Along Logistics (DAL) — Project Summary

**Repository:** `https://github.com/dropalonglogistics-lab/DAL`  
**Branch:** `main`  
**Total Commits:** 209  
**Latest Commit:** `9750f25` (2026-04-07) — *Fix Navbar avatar synchronization and session detection*

---

## 1. Platform Overview

Drop Along Logistics (DAL) is a full-stack transport intelligence, community road-alerts, and on-demand logistics platform built with Next.js (App Router) and Supabase. It combines:

- **Transit & Route Intelligence:** Searchable routes with fares, durations, road conditions, multi-leg JSONB itineraries, featured routes, community route suggestions, and interactive Leaflet maps.
- **Community & Gamification:** Live road alerts (with voting and comments), points system, monthly/active leaderboards, competitions, and referral invites.
- **On-Demand Logistics:** Express package delivery (`/express`) and Personal Shopper / Errand services (`/shopper`) with live order tracking, messaging, and ratings.
- **Multi-Role Partner Ecosystem:** Onboarding flows (with BVN and bank account verification + document uploads) and dedicated dashboards for **Riders**, **Drivers**, **Errand Workers**, and **Businesses**.
- **Operations & Governance:** Full **Admin** moderation/analytics suite and **Superadmin** financial, role management, points audit, broadcast, and platform configuration tools.

---

## 2. Tech Stack & Third-Party Services

| Layer | Technology |
| --- | --- |
| Framework | Next.js `16.1.6` (App Router), React `19.0.0`, TypeScript `5` |
| Backend / DB / Auth / Storage | Supabase (`@supabase/supabase-js`, `@supabase/ssr`, PostgreSQL + PostGIS, Realtime, Storage) |
| Styling & Icons | CSS Modules + Global CSS, Tailwind CSS v4 (`@tailwindcss/postcss`), `lucide-react` |
| Maps | `leaflet`, `react-leaflet` |
| Payments & Payouts | Paystack (subscriptions, wallet top-ups, delivery payments, webhooks, payouts) |
| Caching / Rate Limiting | Upstash Redis (`@upstash/redis`) |
| Email | Resend + `@react-email/components` |
| Push & SMS / OTP | OneSignal (`react-onesignal`), Termii SMS OTP |
| Analytics & Monitoring | PostHog (`posthog-js`), Sentry (`@sentry/nextjs`) |
| Utilities | `papaparse` (CSV route import/export), `react-hot-toast`, `next-sitemap` |

---

## 3. Application Routes (`src/app/`)

### Public & Core Discovery
- `/` — Landing page with live stats row, animated city grid, ticker, Express/Shopper tiles, and route search.
- `/search` — Route search engine with detailed multi-leg route visualization.
- `/alerts`, `/alerts/[id]` — Live road alerts feed, alert creation, voting, and comments.
- `/community` — Community hub, leaderboard, points stats, and competition view.
- `/suggest-route` — Submit new transit routes to the database.
- `/premium`, `/driver-premium` — User and Driver premium subscription pages.
- `/invite/[code]` — Referral landing page.
- `/welcome` — New user onboarding wizard.

### On-Demand Services
- `/express`, `/express/order`, `/express/tracking/[id]` — Express delivery landing, order placement, and live tracking.
- `/shopper`, `/shopper/request`, `/shopper/tracking/[id]` — Personal shopper / errand request flow and live tracking.

### Authentication & Route Protection
- `/login`, `/signup`, `/forgot-password`, `/reset-password`
- `/auth/*` — Login, register, forgot/reset password, OTP verification (`/auth/verify-otp`), OAuth callback (`/auth/callback`), and auth error page.
- Permanent redirects in `next.config.ts`: `/register` -> `/signup`, `/auth/login` -> `/login`, `/auth/register` -> `/signup`.
- `src/middleware.ts` refreshes Supabase sessions, redirects authenticated users away from auth pages to `/profile`, and protects `/dashboard`, `/rider`, `/errand`, `/driver`, `/business`, `/admin`, and `/superadmin`.

### User Account & Dashboard
- `/profile` — SSR-optimized user profile with Supabase Storage avatar upload and admin stats integration (when applicable).
- `/dashboard` — User dashboard overview plus subpages: `/dashboard/orders`, `/dashboard/points`, `/dashboard/routes`, `/dashboard/settings`.

### Partner Onboarding & Role Portals
- **Riders:** `/become-a-rider` -> `/rider`, `/rider/active`, `/rider/earnings`, `/rider/settings`
- **Drivers:** `/become-a-driver` -> `/driver`, `/driver/errands`, `/driver/earnings`, `/driver/settings`
- **Errand Workers:** `/become-an-errand-worker` -> `/errand`, `/errand/tasks`, `/errand/earnings`
- **Businesses:** `/list-your-business` -> `/business`, `/business/products`, `/business/orders`, `/business/analytics`

### Admin & Superadmin
- **Admin (`/admin`):** Overview metrics, `/admin/routes`, `/admin/routes/[id]/edit`, `/admin/all-routes`, `/admin/alerts`, `/admin/community`, `/admin/businesses`, `/admin/riders`, `/admin/users`, `/admin/import` (CSV bulk import).
- **Superadmin (`/superadmin`):** Overview, `/superadmin/roles`, `/superadmin/financials` (payouts), `/superadmin/points-log`, `/superadmin/broadcast`, `/superadmin/settings`.
- `/setup-admin` — Initial admin setup utility.

### Content & Legal
- `/about`, `/blog`, `/careers`, `/contact`, `/help`
- `/privacy`, `/terms`, `/legal/privacy`, `/legal/terms`, `/legal/cookies`

---

## 4. API Routes (`src/app/api/`)

- **Routes & Data:** `/api/routes`, `/api/routes/search`, `/api/routes/[id]/vote`, `/api/import-routes`, `/api/export-routes`, `/api/seed-routes`
- **Alerts & Community:** `/api/alerts`, `/api/alerts/[id]/vote`, `/api/alerts/[id]/comments`, `/api/community/stats`, `/api/community/leaderboard`, `/api/community/my-stats`, `/api/community/competition`, `/api/points/award`
- **Orders & Errands:** `/api/orders/delivery`, `/api/orders/[id]`, `/api/orders/[id]/status`, `/api/orders/[id]/location`, `/api/orders/[id]/rate`, `/api/orders/status/[reference]`, `/api/errands`, `/api/errands/[id]`, `/api/errands/[id]/status`, `/api/errands/[id]/messages`
- **Internal Dispatch:** `/api/internal/assign-rider`, `/api/internal/assign-errand-worker`
- **Payments & Wallet:** `/api/payments/initialize`, `/api/payments/verify/[reference]`, `/api/payments/subscribe`, `/api/payments/wallet/topup`, `/api/payments/payout`, `/api/payments/webhook`
- **Auth & Verification:** `/api/auth/send-otp`, `/api/auth/verify-otp`, `/api/verify-bank`, `/api/verify-bvn`
- **Users & Workers:** `/api/users/profile`, `/api/users/by-phone/[phone]`, `/api/users/[id]/points`, `/api/users/wallet/topup`, `/api/workers/nearby`, `/api/riders/apply`, `/api/riders/[id]/status`, `/api/drivers/apply`, `/api/drivers/[id]/status`, `/api/errand-workers/apply`, `/api/errand-workers/[id]/status`
- **Businesses:** `/api/businesses/apply`, `/api/businesses/[id]`, `/api/businesses/[id]/products`, `/api/businesses/[id]/products/[productId]`
- **Notifications & Misc:** `/api/notifications/email`, `/api/notifications/push`, `/api/waitlist`, `/api/config`
- **Admin & Superadmin:** `/api/admin/*` (analytics, routes, businesses, riders, drivers, errand-workers, points/award, data-maintenance), `/api/superadmin/*` (roles, payouts/approve, points-log, platform-config, search-user)

---

## 5. Database Schema & Supabase Infrastructure

### Core Tables (`supabase/migrations/`)
- **Users & Roles:** `profiles`, `admin_roles`, `notifications`, `waitlists`, `blog_subscribers`, `contact_submissions`
- **Transit & Alerts:** `routes`, `route_suggestions`, `saved_routes`, `alerts`
- **Community & Points:** `community_points`, `points_history`, `points_admin_log`, `competitions`
- **Logistics & Commerce:** `orders`, `errand_messages`, `businesses`, `products`, `payouts`, `platform_config`

### Storage Buckets
- `profiles` — User profile avatars with authenticated upload and public read RLS policies.
- `worker_documents` — Rider, driver, and errand worker verification uploads (NIN slip, driver licence, vehicle photo, headshot).

### Key Migrations Applied (`supabase/migrations/`)
19 SQL migrations from `20260326` through `20260405`, covering:
- Routes schema v2, suggest-route schema & categories, PostGIS consolidation (`20260403_complete_platform_schema.sql`).
- Alerts schema & RLS fixes (`20260404_fix_alerts_schema_and_rls.sql`).
- Non-recursive `admin_roles` table sync and Security Definer RLS fixes (`20260405_admin_roles_recursion_fix.sql`, `20260405_standardized_rls_step_1_2.sql`, `20260405_global_rls_optimization.sql`, `20260405_final_rls_fix.sql`, `20260405_break_final_loop.sql`).
- Realtime enablement, leaderboard points triggers, profile storage bucket, and performance indexes (`20260405_optimization_indexes.sql`).

### Email Templates (`src/emails/`)
- `welcome.tsx`, `order-confirmation.tsx`, `delivery-update.tsx`, `payment-receipt.tsx`, `premium-activated.tsx`, `driver-premium-activated.tsx`, `weekly-rider-summary.tsx`.

---

## 6. Recent Milestones (Apr 2 – Apr 7, 2026)

- **Apr 2:** Completed API infrastructure (points, logistics, premium alerts), legal pages, cookie banner, welcome wizard, referral system, and 404 page.
- **Apr 3:** Consolidated platform database schema with PostGIS & RLS; aligned search with JSONB route legs.
- **Apr 4:** Overhauled search engine and detailed route visualization (preserving all 508+ route entries without deduplication).
- **Apr 5:** Standardized Light mode UI across dashboards; replaced mock data with real-time Supabase data across Admin, Superadmin, User Dashboard, and Profile; added leaderboard point triggers; resolved profiles/admin RLS recursion loops with `admin_roles` and added DB optimization indexes; restored `src/middleware.ts` for session sync.
- **Apr 6:** Unified platform navigation and overhauled User Profile UI with SSR + parallel fetching.
- **Apr 7:** Enabled profile picture upload via Supabase Storage (`profiles` bucket) and fixed Navbar auth state and avatar synchronization.

---

## 7. Setup Checklist for New Machine

1. **Prerequisites:** Node.js `>= 20.9.0`.
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Create `.env.local` in project root** with the required environment variables referenced in `src/`:
   ```env
   # Supabase (Required)
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=

   # Site URL
   NEXT_PUBLIC_SITE_URL=http://localhost:3000

   # Paystack (Payments & Subscriptions)
   PAYSTACK_SECRET_KEY=
   NEXT_PUBLIC_PAYSTACK_PREMIUM_PLAN_CODE=
   NEXT_PUBLIC_PAYSTACK_DRIVER_PLAN_CODE=

   # Email (Resend)
   RESEND_API_KEY=

   # SMS / OTP (Termii)
   TERMII_API_KEY=
   TERMII_SENDER_ID=

   # Push Notifications (OneSignal)
   NEXT_PUBLIC_ONESIGNAL_APP_ID=
   ONESIGNAL_REST_API_KEY=

   # Caching (Upstash Redis)
   KV_REST_API_URL=
   KV_REST_API_TOKEN=

   # Analytics (PostHog)
   NEXT_PUBLIC_POSTHOG_KEY=
   NEXT_PUBLIC_POSTHOG_HOST=

   # Internal / Bot Auth
   BOT_SECRET=
   ```
4. **Run locally:**
   ```bash
   npm run dev
   ```

---

## 8. Housekeeping Notes

- Root directory contains several legacy/debug files that can be reviewed or cleaned up when convenient: `allcode.txt`, `out.html`, `test-profile.js`, `test-profile.ts`, `fix-imports.js`, `src/schema-refactor.js`, `src/app/test-ui/`, and `src/components/ui_temp/`.
- Note on styling: `CONTRIBUTING.md` specifies CSS Modules + Vanilla CSS, while `package.json` also includes Tailwind CSS v4 (`@tailwindcss/postcss`). Keep styling consistent with existing module conventions when editing pages.
