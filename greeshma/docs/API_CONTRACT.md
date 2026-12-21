# AstroConnect API Contract (canonical)

Base URL: `EXPO_PUBLIC_API_BASE_URL` (mobile), Express routes are mounted under `/api`.
Auth: `Authorization: Bearer <accessToken>` on every authenticated route.
Money is INR numeric. Timestamps are ISO strings. Errors are `{ error: string; details?: unknown }`.

## Session DTO

```ts
type Role = 'USER' | 'ASTROLOGER' | 'ADMIN';
type Mode = 'AUDIO' | 'CHAT' | 'VIDEO';

Session = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  principal: { id: string; role: Role; status: string; name: string; mobile: string };
};
```

## Auth

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| POST | `/api/auth/send-otp` | `{ mobile, role, purpose?: 'LOGIN'|'SIGNUP' }` | `{ requestId, expiresInSeconds, resendAfterSeconds, devOtp? }` |
| POST | `/api/auth/verify-otp` | `{ mobile, otp, role, purpose? }` | `{ verificationToken, expiresInSeconds }` |
| POST | `/api/auth/signup` | `{ verificationToken, role, name, dob?, birthTime?, birthPlace?, gender?, email?, experienceYears?, languages?, specialities?, certificates?, termsAccepted? }` | `Session` |
| POST | `/api/auth/login` | `{ verificationToken, role }` | `Session` |
| POST | `/api/auth/refresh` | `{ refreshToken }` | `Session` |
| POST | `/api/auth/logout` | `{ refreshToken? }` | `{ loggedOut: true }` |
| GET | `/api/auth/me` | - | `{ principal, profile }` |

Dev fallback OTP/verification token: `123456`. Production mode requires provider credentials.

## User

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| GET | `/api/users/me` | - | `UserMe` |
| PATCH | `/api/users/me` | `{ name? }` | `UserMe` |
| PUT | `/api/users/me/birth-details` | `{ name?, dob, birthTime, birthPlace, gender, timeUnknown? }` | `{ profile: UserMe, kundali }` |
| PATCH | `/api/users/me/preferences` | `{ language?, notificationTime?, dailyHoroscope? }` | `preferences` |
| GET | `/api/users/me/kundali` | - | `Kundali` |
| GET | `/api/content/daily` | `?date=&rashi=` | `DailyContent` |
| GET | `/api/offers` | `?audience=NEW_USER` | `{ items: Offer[] }` |
| GET | `/api/config/support` | `?audience=USER|ASTROLOGER` | `{ email, phone, responseSla, faqUrl }` |

## Astrologer discovery and workspace

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| GET | `/api/astrologers` | `?q=&onlineOnly=&specialty=&language=&limit=&cursor=` | `{ items: AstrologerCard[], nextCursor }` |
| GET | `/api/astrologers/:id` | - | `AstrologerDetail` |
| GET | `/api/astrologers/:id/reviews` | `?limit=` | `{ items: Review[] }` |
| GET | `/api/astrologers/me` | - | `AstrologerMe` |
| PATCH | `/api/astrologers/me` | editable profile fields only | `AstrologerMe` |
| GET | `/api/astrologers/me/availability` | - | `Availability` |
| PATCH | `/api/astrologers/me/availability` | `{ online?, audio?, chat?, video?, schedule? }` | `Availability` |
| POST | `/api/astrologers/me/break` | `{ minutes }` | `Availability` |
| GET | `/api/astrologers/me/performance` | `?range=7d` | `Performance` |
| GET | `/api/astrologers/me/earnings` | `?range=30d` | `Earnings` |
| GET | `/api/astrologers/me/payouts` | `?limit=&cursor=` | `{ items: Payout[], nextCursor }` |
| GET | `/api/astrologers/me/payouts/:id/statement` | - | statement payload |
| GET | `/api/astrologers/me/notifications` | `?limit=&cursor=` | `{ items, unreadCount, nextCursor }` |
| POST | `/api/astrologers/me/notifications/read-all` | - | `{ unreadCount: 0 }` |

## Consultations

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| POST | `/api/consultations` | `{ astrologerId, mode, topic? }` | `Consultation` |
| GET | `/api/consultations/queue` | - | `{ items: Consultation[] }` |
| POST | `/api/consultations/:id/accept` | - | `Consultation` |
| POST | `/api/consultations/:id/reject` | - | `Consultation` |
| GET | `/api/consultations/active` | - | `Consultation | null` |
| GET | `/api/consultations/:id` | - | `Consultation` |
| PATCH | `/api/consultations/:id/cancel` | - | `Consultation` |
| POST | `/api/consultations/:id/end` | - | `Settlement` |
| POST | `/api/consultations/:id/rate` | `{ rating, review?, tags? }` | `Consultation` |
| POST | `/api/consultations/:id/summary` | `{ aiSummary, category?, isSolved?, astrologerNotes? }` | `Consultation` |
| GET | `/api/consultations/:id/messages` | `?limit=&before=` | `{ items: Message[] }` |
| POST | `/api/consultations/:id/messages` | `{ body, type? }` | `Message` |
| GET | `/api/consultations/:id/kundali` | active consultation only | `Kundali` |
| GET | `/api/consultations/:id/history` | active consultation only | `{ items: ConsultationHistory[] }` |
| POST | `/api/consultations/:id/notes` | `{ remedyType, body }` | `Note` |
| GET | `/api/consultations` | `?type=&status=&limit=&cursor=` | `{ items: ConsultationHistory[], nextCursor }` |

## Wallet and payments

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| GET | `/api/wallet/me` | - | `{ balance, entries }` |
| GET | `/api/wallet/transactions` | `?limit=&cursor=` | `{ items, nextCursor }` |
| POST | `/api/wallet/recharge/order` | `{ amount, method? }` | `{ orderId, amount, gst, total, provider, paymentParams }` |
| POST | `/api/wallet/recharge/confirm` | `{ orderId, providerReference? }` | `{ balance, entry }` |

## Remedies and quotations

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| GET | `/api/remedies/free` | `?type=FREE` | `{ items: Remedy[] }` |
| GET | `/api/remedies/sent` | astrologer | `{ items: Quotation[] }` |
| GET | `/api/remedies/my` | user | `{ items: Quotation[] }` |
| POST | `/api/remedies/quote` | `{ userId, consultationId?, poojaName, amount, notes?, remedyType? }` | `Quotation` |
| POST | `/api/remedies/:id/share` | `{ channel?: 'WHATSAPP' }` | `{ whatsappUrl }` |
| POST | `/api/remedies/:id/pay` | - | `{ orderId, amount, gst, total, paymentParams }` |

## Notifications and support

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| GET | `/api/notifications` | `?limit=&cursor=` | `{ items, unreadCount, nextCursor }` |
| POST | `/api/notifications/read-all` | - | `{ unreadCount: 0 }` |
| POST | `/api/notifications/register` | `{ token, platform }` | `{ registered: true }` |
| POST | `/api/support/tickets` | `{ subject, description, category? }` | `SupportTicket` |

## Realtime

- `POST /api/realtime/ticket` -> `{ ticket, expiresInSeconds }`
- Socket.io auth via `?ticket=`
- Server events: `consultation.incoming`, `consultation.queue.updated`, `consultation.connected`, `consultation.ended`, `message.created`, `wallet.updated`, `billing.tick`, `quotation.updated`, `notification.created`.
- Client events: `consultation.accept`, `consultation.reject`, `message.send`, `typing`, `presence.heartbeat`.

## Canonical DB additions

Existing `User`, `Astrologer`, `Admin`, `WalletLedger`, `Consultation`, `RemedyQuotation`, `PlatformSettings` remain. Additive fields and models:

- `User`: `email`, `avatarUrl`, `status`, `timezone`, `birthLat`, `birthLng`, `placeId`, `profileCompleted`, `language`, `notificationTime`, `dailyHoroscope`, `lastLoginAt`, `deletedAt`.
- `Astrologer`: `expertId`, `avatarUrl`, `bio`, `city`, `state`, `country`, `consultationRatePerMin`, `chatRatePerMin`, `videoRatePerMin`, `isBusy`, `breakUntil`, `lastOnlineAt`, `verificationNote`, `approvedAt`, `rejectedReason`.
- `Consultation`: `topic`, `requestedAt`, `acceptedAt`, `rejectedAt`, `cancelReason`, `endReason`, `ratePerMin`, `offerApplied`, `holdAmount`, `billingSeconds`, `lastBilledAt`, `chatRoomId`.
- `WalletLedger`: `direction`, `currency`, `status`, `sourceType`, `sourceId`, `idempotencyKey`, `metadata`.
- `RemedyQuotation`: `currency`, `expiresAt`, `whatsappMessageId`, `paidAt`, `cancelledAt`.
- `PlatformSettings`: `currency`, `supportEmail`, `supportPhone`, `responseSlaHours`, `faqUrl`, `callAcceptTimeoutSec`, `lowBalanceWarnMinutes`, `minRechargeAmount`.
- New: `OtpVerification`, `RefreshSession`, `DeviceToken`, `AstrologerDocument`, `AstrologerAvailabilitySlot`, `FavoriteAstrologer`, `ConsultationEvent`, `ChatMessage`, `CallSession`, `PaymentOrder`, `PaymentWebhookEvent`, `Notification`, `SupportTicket`, `SupportMessage`, `Remedy`, `Payout`, `AuditLog`, `KundaliRecord`.

Enums added: `UserStatus`, `OtpPurpose`, `DevicePlatform`, `DocumentType`, `DocumentStatus`, `PaymentProvider`, `PaymentStatus`, `PaymentPurpose`, `NotificationType`, `TicketStatus`, `PayoutStatus`, `MessageType`, `RemedyType`, `CallEndReason`, `LedgerDirection`, `LedgerStatus`.
