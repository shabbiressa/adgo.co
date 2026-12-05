# ADGO Digital — Full-Stack Agency Website, Client Portal & Super Admin SaaS

Complete Next.js 15 App Router + TypeScript + Tailwind CSS + MySQL (`mysql2`) digital agency platform for **ADGO Digital** (`https://www.adgodigital.co/`).

## Key Modules
- **Public Agency Website & SEO Routes**: Preserves all indexed routes (`/`, `/about-us`, `/services`, `/services/[category]/[subservice]`, `/voice-agent`, `/portfolio`, `/team`, `/pricing`, `/blog`, `/blog-details/[slug]`, `/contact`, `/privacy-policy`, `/terms-and-conditions`, `/sitemap.xml`, `/robots.txt`).
- **Auth & Business Onboarding (`/login`, `/register`, `/forgot-password`, `/onboarding`)**: Email registration, first-run Super Admin claim flow, multi-step business onboarding, HTML5 canvas electronic signature, and atomic subscription + contract + 2-installment invoice provisioning.
- **18-Module Client Portal (`/client/dashboard`)**: Overview, Business Profile, Package & Deliverables, 9-Track Project Progress, Tasks, Daily/Weekly/Monthly Reports, Bank/JazzCash/Easypaisa Payment Proof Submission, Invoices, Signed Contracts, Documents Library, AES-256-GCM Credentials Vault, Approval Center, Direct Messaging, Support Tickets + Gemini AI Assistant, Notifications, and Client-side PDF Downloads.
- **23-Module Super Admin & 9-Role RBAC Console (`/admin`)**: KPIs, Clients, Leads CRM, Package Builder, Subscriptions, Projects & Tasks, Reports Publisher (with isolated internal notes), Finance Payment Verification & Receipts, Contracts, Team 9-Role RBAC, Vault, Approvals, Tickets, Messages, Broadcast Alerts, Website CMS, Blog/Portfolio/FAQs, SEO & Redirects, Media Library, Integrations, and Audit Logs.

## Deploying to Hostinger Node.js WebApp with MySQL

### 1. Create MySQL Database in Hostinger hPanel
1. Open **Hostinger hPanel → Databases → MySQL Databases**.
2. Create a database, username, and strong password.
3. (Optional) Import `database/schema.mysql.sql` via phpMyAdmin. Note that the application also auto-creates all 31 tables and seeds packages, services, FAQs, and blogs idempotently on first boot if empty.

### 2. Configure Environment Variables
Copy `.env.example` to `.env` (or configure in Hostinger WebApp Environment Variables):

```env
MYSQL_HOST="127.0.0.1"
MYSQL_PORT="3306"
MYSQL_USER="your_hostinger_mysql_user"
MYSQL_PASSWORD="your_hostinger_mysql_password"
MYSQL_DATABASE="your_hostinger_mysql_db"
MYSQL_SSL="false"

SESSION_SECRET="generate-a-long-random-hex-secret"
VAULT_ENCRYPTION_KEY="generate-a-32-byte-base64-or-hex-key"
ADMIN_PASSCODE="optional-first-run-admin-claim-passcode"
GEMINI_API_KEY="optional-gemini-api-key-for-ai-support"
APP_URL="https://www.adgodigital.co"
```

> **Local Sandbox Fallback**: When `MYSQL_HOST` is omitted locally, `lib/db.ts` automatically falls back to Node.js built-in `node:sqlite` (`data/adgo.db`) so previews work immediately with zero external setup.

### 3. Build & Start Commands
```bash
npm install
npm run build
npm run start
```

### 4. First-Run Super Admin Setup
1. Visit `/login`.
2. When no `super_admin` exists in `users`, click **First-Run Setup: Claim Super Admin Account**.
3. Create your agency director account (providing `ADMIN_PASSCODE` if set). Once claimed, first-run claiming locks permanently.
