# AstroConnect Backend

## Setup
1. Copy `.env.example` to `.env` and set real values (especially `DATABASE_URL`, `JWT_SECRET`).
2. Install: `npm install`
3. Generate Prisma client: `npm run prisma:generate`
4. Run migrations: `npm run prisma:migrate`
5. Start dev: `npm run dev` (http://localhost:5000)
6. Production: `npm run build` then `npm start`

## Health
- `GET /health`

## API (MVP)
- `POST /api/auth/send-otp` {mobile}
- `POST /api/auth/verify-otp` {mobile, otp, role: USER|ASTROLOGER} (dev otp: 123456)
- `POST /api/auth/admin/login` {email,password,twoFactorCode}
- `GET /api/users/me` (USER)
- `PUT /api/users/me/birth-details` (USER)
- `GET /api/users/me/history` (USER)
- `GET /api/astrologers` (list)
- `POST /api/astrologers/apply`
- `GET /api/astrologers/me` / `PATCH /api/astrologers/me/availability` / `GET /api/astrologers/me/earnings` (ASTROLOGER)
- `GET /api/admin/users/:id` / `GET /api/admin/users/:id/consultations` / `GET /api/admin/users/:id/transactions` (ADMIN)
- `GET /api/admin/users/:id/summaries` (ADMIN; summary access is audited)
- `PATCH /api/admin/users/:id/video-access` `{ enabled }` / `PATCH /api/admin/users/:id/status` `{ status: ACTIVE|BLOCKED }` (ADMIN)
- `POST /api/admin/users/:id/wallet-credits` `{ amount, reason, idempotencyKey }` (ADMIN)
- `GET /api/wallet/me` / `POST /api/wallet/recharge` (USER)
- `POST /api/consultations/start` / `POST /api/consultations/:id/end` / `POST /api/consultations/:id/rate` / `POST /api/consultations/:id/summary` / `GET /api/consultations/:id`
- `POST /api/remedies/quote` (ASTROLOGER) / `GET /api/remedies/my` (USER) / `POST /api/remedies/:id/mark-paid` (webhook)
- `GET /api/admin/stats` / `GET /api/admin/astrologers` / `PATCH /api/admin/astrologers/:id/status` / `GET /api/admin/consultations` / `GET /api/admin/finance/gst-report` / `GET|PUT /api/admin/settings` / `POST /api/admin/ranking/recompute` (ADMIN)

## Production notes
- Use a strong `JWT_SECRET` and real OTP/SMS provider.
- Razorpay/Cashfree: create order in `/wallet/recharge`, credit wallet only via verified webhook.
- WhatsApp: send template on `/remedies/quote`.
- Kundali: replace placeholder with Swiss Ephemeris service.
- AI summary: plug STT+LLM in `POST /consultations/:id/summary` job.
- Run behind HTTPS (nginx/Caddy) and set `CLIENT_ORIGIN` to your real domains.
