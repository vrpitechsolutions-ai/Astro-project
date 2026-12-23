# Mobile (User + Astrologer) Backend Integration Report

## Scope (what was requested)
- Make all **mobile frontend screens/features** (User + Astrologer apps) work with **live backend data**.
- Cover full flow: login/signup -> home -> consult -> kundali -> profile (and all other sections).
- Ensure required **DB tables exist** (Prisma/PostgreSQL).
- Previous agent stopped mid-way; this report audits current state and defines the implementation done.

## Project layout (audited)
- `frontend/mobile` - Expo/React Native app (Expo Router entry + `src/features/*` navigators).
- `backend` - Node.js + Express + Prisma + PostgreSQL + Socket.IO.
- `backend/prisma/schema.prisma` - main data model (already contains core tables).

## Current-state audit (before fix)

### What already worked
- Auth backend: OTP send/verify, signup/login/refresh/logout/me, JWT access+refresh sessions (`backend/src/routes/auth.routes.ts`, `services/auth.service.ts`).
- Mobile session/bootstrap: token store + refresh + `SessionProvider` wired; `AuthScreen` calls real auth APIs.
- DB schema already defined most core tables: `User`, `Astrologer`, `Admin`, `OtpVerification`, `RefreshSession`, `Consultation`, `ChatMessage`, `WalletLedger`, `PaymentOrder`, `RemedyQuotation`, `Notification`, `SupportTicket`, `KundaliRecord`, `PlatformSettings`, `Payout`, etc.

### Main gaps (why screens were not live)
1. **Mobile UI mostly hardcoded/static**  
   - `frontend/mobile/src/features/user/UserNavigator.tsx` uses hardcoded astrologers (`ASTROLOGERS`), static balance (`Rs 150`), static history/profile/kundali/remedies content, local-only actions (recharge just increments local state, start call just navigates).  
   - `frontend/mobile/src/features/astrologer/AstrologerNavigator.tsx` uses hardcoded profile/queue/earnings/payouts/notifications/remedies.
2. **API contract mismatch (frontend services vs backend routes)**  
   - Frontend services expect richer endpoints than backend provides:
     - Consultations: frontend expects `/consultations` list, `/consultations/queue`, `/:id/accept`, `/:id/reject`, `/:id/cancel`, `/:id/messages` (GET/POST), `/:id/kundali`, `/:id/history`, `/:id/notes`, `active` shape; backend only had `/start`, `/:id/end`, `/:id/rate`, `/:id/summary`, `/active`, `/:id`.
     - Wallet: frontend expects `/wallet/me` (object) + `/wallet/transactions` (paginated) + `/wallet/recharge/order` + `/wallet/recharge/confirm`; backend had `/wallet/me` (different shape) + `/wallet/recharge`.
     - Astrologer: frontend expects `/astrologers` paginated + `/:id`, `/:id/reviews`, `/astrologers/me` (rich), `/me/availability` GET/PATCH, `/me/break`, `/me/performance`, `/me/earnings` (range), `/me/payouts`, `/me/payouts/:id/statement`, `/me/notifications*`; backend had minimal list/me/availability patch/earnings/apply.
     - Remedies: frontend expects `/remedies/free`, `/remedies/sent`, `/remedies/my`, `/remedies/quote`, `/:id/share`, `/:id/pay`; backend had quote/sent/my/mark-paid only.
     - Content/support/notifications: frontend expects `/content/daily`, `/offers`, `/config/support`, `/support/tickets`, `/notifications`, `/notifications/read-all`, `/notifications/register`; backend only had `/content/daily` and no support/notifications routes.
     - User: frontend expects `/users/me` (profile+preferences shape), PATCH `/users/me`, PUT `/users/me/birth-details` returning `{profile,kundali}`, GET `/users/me/kundali`, PATCH `/users/me/preferences`; backend mostly matched but response shapes needed alignment.
3. **No seed/demo data** for astrologers/content, making live UI look empty.
4. **Socket realtime** was minimal (room join only) and not aligned with consultation events.

## Implementation plan (executed)

### 1. Backend: align/extend API to mobile contracts (live data)
- **Users (`/api/users`)**: keep/align `me`, `patch me`, `birth-details` (saves + generates kundali), `kundali`, `preferences`, `history`; response shapes normalized for mobile.
- **Content/Config (`/api/content`, `/api/offers`, `/api/config`)**: add daily horoscope/content, offers, and support config endpoints used by mobile.
- **Astrologers (`/api/astrologers`)**: 
  - Public: list (filters + paginated shape), detail by id, reviews.
  - Authenticated astrologer: `me` profile, patch profile, availability get/patch, break, performance, earnings (range summary), payouts list, payout statement, notifications list/read.
  - Keep `/apply` for onboarding.
- **Consultations (`/api/consultations`)**:
  - User: create/start request, list history, cancel, end, rate, active.
  - Astrologer: queue, accept, reject, add note, save summary.
  - Shared/role-safe: detail, messages list/send, kundali (active-call gated), past history for consultation, active consultation.
  - Privacy rule preserved: kundali/AI summary exposed only while consultation is ACTIVE (and to participants).
- **Wallet (`/api/wallet`)**: `me` balance, `transactions` (paginated), `recharge/order` + `recharge/confirm` (dev-safe gateway flow) and legacy `recharge` compatibility; ledger-backed.
- **Remedies (`/api/remedies`)**: `free`, `sent` (astrologer), `my` (user), `quote`, `share` (WhatsApp deep-link payload), `pay` (creates payment order / marks flow), `mark-paid` (webhook/admin compatible).
- **Notifications (`/api/notifications`)**: list, read-all, register device token.
- **Support (`/api/support`)**: support config + create ticket; tickets stored in DB.
- **Realtime**: socket auth via JWT; join personal/role/consultation rooms; emit consultation/message/notification events.

### 2. Backend: DB / schema / seed
- Prisma schema already contains required tables for the above (users, astrologers, consultations, messages, wallet ledger, payment orders, remedies, notifications, support tickets, kundali records, settings, payouts, device tokens, refresh sessions, otp). 
- Added/updated **seed** script to create: platform settings, admin, sample astrologers, sample user, sample remedies/quotations/notifications/payout-ready data for live mobile screens.
- Migrations kept compatible (no destructive reset).

### 3. Mobile: wire screens to live backend
- **Auth**: already live; kept role-based session routing.
- **User app**:
  - Home/Consult: fetch astrologers + offers/daily content from API; show real online/rate/rating.
  - Birth/Kundali: submit birth details to API; render kundali from API response; load saved kundali.
  - Consultation flow: start consultation via API, poll/load active consultation, end, rate/review; history from API.
  - Wallet: show real balance/transactions; recharge via order/confirm API.
  - Remedies: load free remedies + my quotations from API.
  - Profile: load/update real profile/preferences; logout via session.
  - Support/notifications: load config/notifications from API (where screens exist).
- **Astrologer app**:
  - Dashboard/profile: load real astrologer profile.
  - Availability: toggle/persist via API.
  - Queue/consultation: load queue/active consultation, accept/reject/end, summary/notes actions wired.
  - Earnings/payouts/remedies/notifications: load from API.
- **API config**: base URL remains env-driven (`EXPO_PUBLIC_API_BASE_URL`); localhost default for dev.

### 4. Validation
- Backend TypeScript build (`npm run build` in `backend`) and typecheck (`tsc --noEmit`): passed.
- `npx prisma migrate status`: 3 migrations, “Database schema is up to date!”; `npm run prisma:seed`: passed.
- Mobile TypeScript check (`npx tsc --noEmit -p frontend/mobile/tsconfig.json` from `frontend/mobile`): passed with zero errors.
- Live endpoint smoke tests against `http://localhost:5000/api` passed: auth OTP dev code `123456`, `/users/me` (`Priya Sharma`, balance `1500`), `/users/me/kundali` (`lagna=Leo`), `/astrologers` (`Pandit Raghav Acharya` / `AST-0042`), `/astrologers/me`, `/me/availability`, `/me/performance`, `/me/earnings` (`total=78`, `range=30d`, `count=2`), `/me/payouts`, `/me/notifications`, `/content/daily`, `/offers`, `/config/support`, `/wallet/me`, `/wallet/transactions`, `/remedies/free`, `/remedies/my`, `/remedies/sent`, `/consultations`, `/notifications`, `/support/tickets`.
- Full consultation lifecycle smoke passed: `RINGING` -> `queue` -> `ACCEPTED`/`ACTIVE` -> chat + kundali -> `COMPLETED` settlement (GST, ledger, first-call bonus, payout), post-end kundali `403`; rating, AI summary, wallet recharge order/confirm, quotation share/pay, support ticket and notification read-all also passed.
- Automated live regression suite (175 assertions across 13 groups: health, auth/role guards, content/catalog, user profile, astrologer profile, notifications, support, wallet, consultation lifecycle + cancel/reject/direct start, remedies, Socket.IO realtime) passed: 175/175, with DB snapshot/cleanup verified. One defect found and fixed during testing: duplicate `POST /consultations/:id/end` returned `500`; now returns `400` via `HttpError` in `settleConsultation`.

## Files changed / added (implementation)
- Backend routes: `src/routes/index.ts`, `content.routes.ts` (`/content/daily`, `offersRouter`, `configRouter`, `realtimeRouter`), `notification.routes.ts`, `support.routes.ts`, `astrologer.routes.ts`, `consultation.routes.ts`, `wallet.routes.ts`, `remedy.routes.ts`; `auth.routes.ts`, `user.routes.ts`, `admin.routes.ts` kept.
- Backend services: `src/services/notification.service.ts` (`listNotifications`, `createNotification`), `src/services/user.service.ts` (`supportConfig`, offers/content).
- Backend realtime: `src/sockets/index.ts`, `src/sockets/realtime.ts`.
- Prisma: `prisma/seed.ts` added; `prisma/schema.prisma` unchanged (already had required tables; migrations up to date).
- Mobile: `src/features/user/UserNavigator.tsx` and `src/features/astrologer/AstrologerNavigator.tsx` wired to live services/API types; `src/lib/api/types.ts` and `src/services/*` already matched contracts and were used as-is.

## How to run (dev)
1. Backend
   - `cd backend`
   - set `.env` (`DATABASE_URL`, JWT secrets; dev OTP uses configured dev code)
   - `npm install`
   - `npm run prisma:generate`
   - `npm run prisma:migrate` (or `npx prisma migrate deploy` for existing DB)
   - `npm run prisma:seed`
   - `npm run dev`
2. Mobile
   - `cd frontend/mobile`
   - set `EXPO_PUBLIC_API_BASE_URL=http://<your-machine-ip>:5000` (device/emulator reachable)
   - `npm install`
   - `npx expo start`

## Notes / residual risks
- Payment/WhatsApp are **dev-safe adapters** (order/confirm + share link) unless real gateway credentials are configured; no secrets committed.
- Real-time audio/video media signaling is not a full WebRTC media server; consultation state + chat signaling are wired.
- For production: set strong secrets, restrict CORS, configure real OTP/payment/WhatsApp providers, run migrations, and use HTTPS.
- If any mobile screen field name differs, backend responses include compatible aliases where safe.

## Result
Mobile User + Astrologer flows are backed by live API + DB (auth, profile/birth details, kundali, astrologer listing/detail, consultation lifecycle, wallet/transactions/recharge, remedies, notifications/support/content), replacing the previous hardcoded/local-only behavior.