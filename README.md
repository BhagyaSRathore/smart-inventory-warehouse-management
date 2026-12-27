# SmartInventory — AI-Powered Inventory & Warehouse Management System

**SmartInventory** is a full-stack, enterprise-style inventory and multi-warehouse management platform built for operations teams. It combines real-time stock tracking, multi-hub logistics visibility, **Clerk authentication**, **bulk CSV import/export**, **demand & restock intelligence**, and an **AI Warehouse Assistant** across web and mobile clients.

---

## Key Features

- **Enterprise SaaS Dashboard**
  - Clean light-blue & white design system (`#2563EB` primary, `#EAF2FC` sidebar, `#F3F7FC` canvas, `#172554` navy typography).
  - Live **Stock Overview** KPI strip, **Stock In vs Stock Out** movement trend chart, **Total Inventory Value (₹)**, **Warehouse Stock Distribution**, right-side **Manager Profile**, **Notifications**, and **Stock Highlights** panels.
- **Clerk Authentication & RBAC**
  - Modern split-panel **Sign In / Sign Up** powered by **Clerk Core 3 (`@clerk/react` & `@clerk/backend`)** with email, password, SSO, MFA, and native `<UserButton />` session management.
  - Automatic backend user sync into the database with role-based access control (`ADMIN`, `WAREHOUSE_MANAGER`, `STAFF`) and legacy JWT fallback for mobile clients.
- **Multi-Warehouse & Inventory Management**
  - Pre-seeded with realistic **Jaipur & pan-India** logistics hubs (*Jaipur Central Hub — Sitapura*, *Jaipur North Depot — VKI*, *Delhi NCR — Okhla*, *Mumbai West — Bhiwandi*, *Bengaluru Tech Depot — Whitefield*).
  - Full rack-level tracking, capacity utilization bars, stock-in, stock-out, inter-warehouse transfers, and inventory adjustments.
- **Product Catalog + Bulk CSV Import & Export**
  - Search, category/status filters, product creation, and detailed views.
  - **Bulk Import CSV** modal (Products & Stock-In) with downloadable templates, live preview table, row-level validation, and auto-matching by name/SKU.
  - **Export CSV** to download filtered product catalogs instantly.
- **AI Inventory Assistant & Analytics**
  - Natural-language chat powered by **Google Gemini** (`@google/genai`) with live database context and automatic SKU matching.
  - Built-in **database fallback intelligence engine** ensures accurate answers for low stock, restock recommendations, top warehouses, recent movements, and SKU risk even when `GEMINI_API_KEY` or the ML service is offline.
- **Centralized Notification Center**
  - KPI summary strip, live search, pill filters (*All*, *Unread*, *Stock Alerts*, *Orders*, *System*), deep-link action buttons, one-click dismiss, **Clear Read**, **Mark All Read**, and real-time **Topbar bell badge sync**.
- **Manager Profile & Settings**
  - Hero profile banner with Clerk avatar, role permissions checklist, editable contact info, and persisted alert preference toggles.
- **Cross-Platform Ecosystem**
  - React web dashboard, Node.js/Express 5 API, Python FastAPI ML microservice, and React Native mobile app.

---

## Architecture & Project Structure

```text
smart-inventory-warehouse-management/
├── web/                  # React 18 + Vite 5 web dashboard (Clerk Core 3, Recharts, Lucide)
├── backend/              # Node.js + Express 5 REST API (Prisma/Postgres or in-memory simple mode)
├── ml-service/           # Python FastAPI service (demand forecasting, restock & risk scoring)
├── MobileApp/            # React Native mobile app (Redux Toolkit + Axios)
├── database/             # Prisma contract, schema, and migrations
├── docs/                 # Architecture and development guides
├── render.yaml           # Render deployment blueprint
├── supabase-schema.sql   # PostgreSQL schema for Supabase
└── supabase-seed.sql     # Realistic Jaipur & pan-India seed dataset
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Web Frontend** | React 18, Vite 5, React Router 6, Clerk (`@clerk/react`), Recharts, Lucide React, Plus Jakarta Sans / Inter |
| **Backend API** | Node.js (ESM), Express 5, Clerk (`@clerk/backend`), Prisma ORM Postgres (`@prisma/orm-postgres`), bcrypt, JWT, Google GenAI SDK (`@google/genai`), Firebase Admin SDK |
| **ML Service** | Python 3.10+, FastAPI, Uvicorn |
| **Mobile App** | React Native, Redux Toolkit, Axios |
| **Database** | PostgreSQL (Supabase / Render) with automatic in-memory fallback (`backend/simple-db.js`) for instant local development |

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 18+** (Node 20+ recommended for Clerk Core 3) and **npm**
- A free [Clerk](https://dashboard.clerk.com) application for web sign-in/sign-up
- *(Optional)* PostgreSQL / [Supabase](https://supabase.com) database — when `DATABASE_URL` is omitted, the backend runs automatically in in-memory mode with Jaipur & pan-India sample data
- *(Optional)* Python 3.10+ to run the `ml-service`

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` (see `backend/.env.example`):

```env
# Optional: omit to run in automatic in-memory mode
# DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres

# Clerk Authentication (required to verify web tokens)
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
CLERK_ADMIN_EMAILS=your-email@example.com

# Legacy / MobileApp JWT secret
JWT_SECRET=your-random-32-character-secret-key

NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

# Optional: enables Gemini-generated prose on /api/ai/chat
GEMINI_API_KEY=your-gemini-api-key
```

Start the backend:

```bash
npm run dev
```

API runs at `http://localhost:5000` (health check: `GET http://localhost:5000/health`).

### 2. Web Frontend Setup

```bash
cd web
npm install
```

Create `web/.env` (see `web/.env.example`):

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
```

Start the frontend:

```bash
npm run dev
```

Open **`http://localhost:5173/login`**, create your account with Clerk, and explore the dashboard.

### 3. ML Service Setup (Optional)

```bash
cd ml-service
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 4. PostgreSQL / Supabase Setup (Optional, for Persistent Storage)

1. Create a Supabase project and copy the connection string into `DATABASE_URL`.
2. Run **`supabase-schema.sql`** in the Supabase SQL Editor.
3. Run **`supabase-seed.sql`** to populate the Jaipur & pan-India warehouses, suppliers, products, inventory, movements, and demo admin account (`admin@inventory.com` / `admin123` for legacy JWT/mobile login).

---

## Core API Endpoints

All routes are prefixed with `/api`:

| Route | Purpose |
| --- | --- |
| `/api/auth` | Clerk/JWT auth, current user profile (`/me`), password change/reset, admin user management |
| `/api/dashboard` | Summary KPIs, low-stock & out-of-stock lists, recent stock movements |
| `/api/products` | Product CRUD and barcode lookup |
| `/api/categories` | Product category listing & creation |
| `/api/suppliers` | Supplier management |
| `/api/customers` | Customer management |
| `/api/warehouses` | Multi-warehouse listing & details |
| `/api/racks` | Rack / zone management |
| `/api/inventory` | Inventory levels, low-stock, stock-in, stock-out, transfer, adjustment |
| `/api/stock-movements` | Audit trail of all `IN` / `OUT` movements |
| `/api/orders` | Unified order management |
| `/api/purchase-orders` | Purchase order workflows |
| `/api/sales-orders` | Sales order workflows |
| `/api/notifications` | Alerts feed, unread count, mark read, mark all read, delete |
| `/api/ai` | AI Inventory Assistant chat (`/api/ai/chat`) |

---

## Deployment Guide

### Frontend (Vercel)
1. Import the repository on Vercel and set **Root Directory** to **`web`** (so `web/vercel.json` handles SPA routing and avoids `404` on `/login` or `/dashboard`).
2. Set Environment Variables:
   - `VITE_API_BASE_URL` = `https://<your-render-backend>.onrender.com/api`
   - `VITE_CLERK_PUBLISHABLE_KEY` = `pk_...`
3. Deploy.

### Backend (Render)
1. Create a Node Web Service with **Root Directory** = **`backend`**, **Build Command** = `npm install`, **Start Command** = `npm start`, **Health Check Path** = `/health`.
2. Set Environment Variables:
   - `CLERK_SECRET_KEY`, `CLERK_ADMIN_EMAILS`
   - `JWT_SECRET`, `NODE_ENV=production`, `PORT=5000`
   - `FRONTEND_URL` = `https://<your-vercel-domain>.vercel.app`
   - `DATABASE_URL` (Supabase Postgres URI)
   - `GEMINI_API_KEY` *(optional)*
3. Deploy.

---

## Additional Documentation

- [Architecture Guide](docs/architecture.md)
- [Development Guide](docs/development-guide.md)
- [Database Notes](database/README.md)
- [ML Service README](ml-service/README.md)
