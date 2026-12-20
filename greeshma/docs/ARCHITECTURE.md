# AstroConnect — Production-Ready System Architecture

This document defines the production architecture, data flows, and folder structure for **AstroConnect** across all portals:
- **User Portal:** Mobile App (React Native) + Web (ReactJS)
- **Astrologer Portal:** Mobile App (React Native) + Web Dashboard (ReactJS)
- **Admin Portal:** Web Console (ReactJS)
- **Marketing Website:** Single-Page Application (ReactJS)
- **Shared Backend:** Node.js + Express + PostgreSQL + Prisma

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Clients["Client Applications"]
        UM["User Mobile App (React Native)"]
        UW["User Web Portal (ReactJS)"]
        AM["Astrologer Mobile App (React Native)"]
        AW["Astrologer Web Console (ReactJS)"]
        AD["Admin Web Portal (ReactJS + 2FA)"]
        MK["Marketing SPA (ReactJS)"]
    end

    subgraph Gateway["API & Real-Time Layer (Node.js)"]
        API["REST API Gateway (Express + JWT + RBAC)"]
        WS["WebSocket / Socket.io Server (Live Calls, Chat, Availability)"]
        CRON["Background Workers (BullMQ / Cron: Daily Updates, AI Jobs, Ranking)"]
    end

    subgraph Core["Core Backend Services"]
        AUTH["Auth & Roles Service (OTP, JWT, Admin 2FA)"]
        BILL["Billing & Wallet Ledger (GST 18%, 50/50 Split, Slabs)"]
        CALL["Call / Chat Engine (WebRTC / VoIP Signaling)"]
        KUND["Kundali & Shani Engine (Swiss Ephemeris)"]
        RANK["Priority Ranking Engine (40/20/20/20 Score)"]
        NOTIF["Notification Service (FCM Push, SMS, WhatsApp)"]
    end

    subgraph AI["AI Continuity Layer"]
        STT["Speech-to-Text (Call Recording)"]
        LLM["LLM Summarizer (Call + Chat Logs)"]
    end

    subgraph Data["Data & Storage"]
        PG[("PostgreSQL + Prisma ORM")]
        REDIS[("Redis (Cache, Heartbeat, Pub/Sub)")]
        S3[("Object Storage (Kundali PDFs, Recordings, Docs)")]
    end

    subgraph External["Third-Party Integrations"]
        PGW["Payment Gateway (Razorpay / Cashfree)"]
        WA["WhatsApp Business API"]
        VOIP["Telephony / WebRTC"]
        GEO["Geocoding / Place Search API"]
    end

    UM & UW & AM & AW & AD & MK --> API
    UM & UW & AM & AW --> WS

    API --> AUTH & BILL & CALL & KUND["Kundali & Shani Engine (Swiss Ephemeris)"] & RANK & NOTIF
    WS --> CALL & BILL

    AUTH & BILL & CALL & KUND & RANK --> PG
    WS --> REDIS
    CRON --> KUND & RANK & NOTIF & AI

    CALL --> STT --> LLM --> PG
    KUND --> S3
    CALL --> S3

    BILL --> PGW
    NOTIF --> WA
    CALL --> VOIP
    KUND --> GEO
```

---

## 2. Live Consultation, Privacy & Billing Flow

Kundali and past AI summaries are **strictly view-only** and **auto-hidden** the moment the call ends.

```mermaid
flowchart LR
    A["User taps Call / Chat"] --> B{"Wallet Balance >= Min?"}
    B -- No --> C["Prompt Quick Recharge (+18% GST)"]
    B -- Yes --> D["Create Call Session & Notify Astrologer"]
    D --> E{"Astrologer Accepts?"}
    E -- No / Timeout --> F["Mark Missed / Try Next"]
    E -- Yes --> G["Issue Short-Lived Call Token"]
    G --> H["Open Live Console: Kundali + AI Summary (View-Only)"]
    H --> I["Per-Minute Billing Starts"]
    I --> J{"New User at 4:00?"}
    J -- Yes --> K["Show Amber Low-Balance Banner + One-Tap Recharge"]
    K --> I
    J -- No --> L{"Call Ends or Balance = 0?"}
    L -- Yes --> M["Expire Call Token -> Auto-Hide Kundali & Summary"]
    M --> N["Credit Astrologer (Level Slab) & Collect User Rating"]
    N --> O["Trigger AI Summary Job for Next Astrologer"]
```

---

## 3. AI Summary & WhatsApp Remedy Flow

```mermaid
flowchart LR
    subgraph AI_Flow["AI Continuity"]
        R1["Call Recording / Chat Log"] --> R2["Speech-to-Text"]
        R2 --> R3["LLM Summary (Problem, Category, Conclusion, Remedies, Status)"]
        R3 --> R4["Encrypted Summary Store (PostgreSQL)"]
        R4 --> R5["Visible to Next Astrologer (On-Call Only)"]
    end

    subgraph Remedy_Flow["Remedies & WhatsApp Quotation"]
        Q1["Astrologer Selects Pooja / Remedy"] --> Q2["Generate Quote ID (Q-xxxx)"]
        Q2 --> Q3["Send WhatsApp Template Message"]
        Q3 --> Q4["User Pays via App or WhatsApp Link"]
        Q4 --> Q5["Payment Webhook Updates Status to Paid"]
    end
```

---

## 4. Production-Ready Folder Structure (`mine/`)

Following your exact **ReactJS (`frontend/`)** and **React Native (`expo-router`)** templates, here is how the workspace is organized:

```text
mine/
├── docs/
│   └── ARCHITECTURE.md              # This architecture & flowcharts
│
├── apps/
│   ├── user-mobile/                 # React Native (Expo Router) - User App
│   ├── user-web/                    # ReactJS + Vite - User Web Portal
│   ├── astrologer-mobile/           # React Native (Expo Router) - Astrologer App
│   ├── astrologer-web/              # ReactJS + Vite - Astrologer Web Dashboard
│   ├── admin-web/                   # ReactJS + Vite - Admin Console (2FA, Finance, GST)
│   └── marketing-spa/               # ReactJS + Vite - Single-Page Marketing Website
│
└── backend/                         # Node.js + Express + PostgreSQL + Prisma
    ├── prisma/
    │   ├── schema.prisma            # Users, Astrologers, WalletLedger, Calls, Summaries, Quotes
    │   └── migrations/
    └── src/
        ├── modules/
        │   ├── auth/                # OTP, JWT, Admin 2FA
        │   ├── users/               # Birth details, Kundali, Daily updates
        │   ├── astrologers/         # Onboarding, Availability, Levels, Slabs
        │   ├── consultations/       # Call/Chat sessions, Live tokens, Ratings
        │   ├── wallet/              # Ledger, GST 18%, Razorpay/Cashfree webhooks
        │   ├── remedies/            # Pooja quotations, WhatsApp Business API
        │   ├── ai/                  # Transcription & LLM summary pipeline
        │   └── admin/               # Ranking engine, Live monitor, GST CSV export
        ├── sockets/                 # Live call signaling, 4:00 warning, availability
        └── jobs/                    # Cron jobs (Horoscope, Panchang, Ranking, Payouts)
```

---

## 5. Pictorial Folder & File Structure (By Portal & Backend)

### 5.1 User Portal (`user-mobile/` + `user-web/`)

```mermaid
flowchart TD
    USER["User Portal"] --> UM["user-mobile (React Native)"]
    USER --> UW["user-web (ReactJS + Vite)"]

    subgraph Mobile["User Mobile App (src/app/)"]
        UM_AUTH["(auth)/ -> login.tsx, otp-verification.tsx"]
        UM_TABS["(tabs)/ -> home.tsx, kundali.tsx, wallet.tsx, history.tsx, remedies.tsx"]
        UM_CALL["call/ -> live-call.tsx, chat.tsx, rating.tsx"]
    end

    subgraph Web["User Web Portal (src/features/)"]
        UW_F1["auth/ -> Login, OTP, BirthDetails"]
        UW_F2["kundali/ -> Chart, ShaniDetails, PDFDownload"]
        UW_F3["consultation/ -> LiveCall, Chat, Rating"]
        UW_F4["wallet/ -> Balance, GSTBreakup, Recharge"]
        UW_F5["remedies/ -> PoojaList, WhatsAppQuote"]
    end

    UM --> Mobile
    UW --> Web
```

### 5.2 Astrologer Portal (`astrologer-mobile/` + `astrologer-web/`)

```mermaid
flowchart TD
    ASTRO["Astrologer Portal"] --> AM["astrologer-mobile (React Native)"]
    ASTRO --> AW["astrologer-web (ReactJS + Vite)"]

    subgraph AM_Sub["Astrologer Mobile App (src/app/)"]
        AM_AUTH["(auth)/ -> apply.tsx, login.tsx"]
        AM_TABS["(tabs)/ -> dashboard.tsx, availability.tsx, earnings.tsx, ratings.tsx"]
        AM_CALL["live-call/ -> console.tsx, kundali-view.tsx, remedies.tsx"]
    end

    subgraph AW_Sub["Astrologer Web Console (src/features/)"]
        AW_F1["dashboard/ -> Stats, WeeklyChart, PriorityStatus"]
        AW_F2["live-console/ -> KundaliViewOnly, AIHistoryViewOnly, Notes"]
        AW_F3["earnings/ -> MonthlyTotal, LevelSlab, PayoutPDF"]
        AW_F4["remedies/ -> SendQuotation, FreeRemedy"]
        AW_F5["availability/ -> AudioToggle, ChatToggle, VideoToggle"]
    end

    AM --> AM_Sub
    AW --> AW_Sub
```

### 5.3 Admin Portal (`admin-web/`)

```mermaid
flowchart TD
    ADMIN["admin-web (ReactJS + Vite)"] --> AD_APP["src/app/ (Router & Providers)"]
    ADMIN --> AD_LAY["src/layouts/ (DashboardLayout, AuthLayout)"]
    ADMIN --> AD_FEAT["src/features/"]

    subgraph Admin_Modules["Admin Feature Modules"]
        AD_F1["auth/ -> AdminLogin, 2FAVerification"]
        AD_F2["dashboard/ -> ActiveUsers, LiveCalls, Revenue7Days, Leaderboards"]
        AD_F3["astrologers/ -> Onboarding, VerifyReject, StatusToggle"]
        AD_F4["ranking/ -> PriorityWeights, LevelSlabs, Alerts"]
        AD_F5["live-monitor/ -> ActiveSessionsFeed, QualityAudit"]
        AD_F6["finance/ -> RevenueSplit, PayoutBatches, GSTExportCSV"]
        AD_F7["settings/ -> RatesConfig, VideoAccessList"]
    end

    AD_FEAT --> Admin_Modules
```

### 5.4 Shared Backend (`backend/`)

```mermaid
flowchart TD
    BE["backend (Node.js + Express + Prisma)"] --> PRISMA["prisma/ (schema.prisma, migrations/)"]
    BE --> SRC["src/"]

    subgraph Modules["src/modules/"]
        M_AUTH["auth/ -> otp.controller, jwt.middleware, 2fa.service"]
        M_USER["users/ -> birthDetails, kundali.service, dailyUpdates"]
        M_ASTRO["astrologers/ -> onboarding, availability, levels"]
        M_CALL["consultations/ -> session, liveToken, billing, rating"]
        M_WAL["wallet/ -> ledger.service, gst, razorpay.webhook"]
        M_REM["remedies/ -> quotation, whatsapp.service"]
        M_AI["ai/ -> stt.service, llmSummary, continuity"]
        M_ADM["admin/ -> ranking, auditLog, gstReport"]
    end

    subgraph Realtime["Real-time & Background"]
        SOCK["sockets/ -> callSignaling, lowBalance4Min, availability"]
        JOBS["jobs/ -> dailyHoroscope, priorityScore, payout"]
    end

    SRC --> Modules
    SRC --> Realtime
```

