# Smart Inventory & Warehouse Management System

An AI- and ML-assisted platform for intelligent inventory tracking, warehouse management, order processing, demand prediction, and restock recommendations across web and mobile clients.

## Project Structure

```text
smart-inventory-warehouse-management/
├── backend/          # Node.js + Express 5 REST API (Prisma/PostgreSQL or in-memory simple mode)
├── web/              # React 18 + Vite web dashboard
├── ml-service/       # Python FastAPI service for demand prediction, restock & risk scoring
├── MobileApp/        # React Native mobile application
├── database/         # Prisma contract, schema, and migrations
├── docs/             # Architecture and development guides
├── render.yaml       # Render deployment blueprint
├── supabase-schema.sql
└── supabase-seed.sql
```

## Key Features

- **Authentication & RBAC** — JWT authentication with role-based access (`ADMIN`, `WAREHOUSE_MANAGER`, `STAFF`), password change/reset, and user management endpoints.
- **Inventory & Warehouse Management** — Track products, categories, suppliers, customers, warehouses, racks, stock levels, and low-stock alerts.
- **Stock Operations** — Stock-in, stock-out, inter-warehouse transfers, inventory adjustments, and full stock movement history.
- **Orders** — Unified orders plus purchase orders and sales orders workflows.
- **AI Assistant & Analytics** — Dashboard summaries, demand predictions, restock recommendations, notifications, and Gemini-powered AI chat assistant.
- **Cross-Platform** — Web dashboard (React/Vite) and MobileApp (React Native) backed by the same Express API.

## Tech Stack

- **Web Frontend:** React 18, Vite 5, React Router 6, Recharts, Lucide React
- **Backend API:** Node.js (ESM), Express 5, JWT, bcrypt, Prisma ORM Postgres (`@prisma/orm-postgres`), Google GenAI SDK, Firebase Admin SDK
- **ML Service:** Python, FastAPI, Uvicorn
- **Mobile App:** React Native, Redux Toolkit, Axios
- **Database:** PostgreSQL (Supabase / Render) with an optional in-memory mode (`simple-db.js`) for quick local development

## Getting Started (Local Development)

### Prerequisites

- Node.js 18+ and npm
- Python 3.10+ (optional, only if running `ml-service`)
- PostgreSQL / Supabase database (optional — backend runs in simple in-memory mode when `DATABASE_URL` is unset)

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:

```env
# Optional: omit DATABASE_URL to run in in-memory simple mode
# DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres

JWT_SECRET=your-random-32-character-secret-key-here
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

# Optional: enables AI Assistant (/api/ai/chat)
GEMINI_API_KEY=your-gemini-api-key-here
```

Start the backend server:

```bash
npm run dev       # runs server.js (auto-uses in-memory DB if DATABASE_URL is unset)
# or
npm run simple    # runs server-simple.js explicitly with in-memory DB
```

The API runs at `http://localhost:5000`. Health check: `GET http://localhost:5000/health`.

### 2. Web Frontend Setup

```bash
cd web
npm install
```

Create `web/.env` from `web/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the Vite dev server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. ML Service Setup (Optional)

```bash
cd ml-service
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 4. Database Setup (PostgreSQL / Supabase)

If using PostgreSQL instead of in-memory mode:

1. Set `DATABASE_URL` in `backend/.env`.
2. Run `supabase-schema.sql` in your database SQL editor.
3. Run `supabase-seed.sql` (or `cd backend && node seed.js`) to create the default admin account and sample data.

## Default Demo Credentials

- **Email:** `admin@inventory.com`
- **Password:** `admin123`
- **Role:** `ADMIN`

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Start API with nodemon + tsx (`server.js`)
- `npm run simple` — Start API with nodemon + tsx (`server-simple.js`)
- `npm start` — Start API in production mode (`tsx server.js`)

### Web (`web/`)
- `npm run dev` — Start Vite dev server on port `5173`
- `npm run build` — Build production bundle into `web/dist`
- `npm run preview` — Preview production build locally

## Core API Routes

All routes are prefixed with `/api`:

| Prefix | Description |
| --- | --- |
| `/api/auth` | Register, login, profile (`/me`), change/reset password, admin user/role management |
| `/api/dashboard` | Summary KPIs, low-stock & out-of-stock lists, recent movements |
| `/api/products` | Product CRUD and barcode lookup |
| `/api/categories` | Category listing and creation |
| `/api/suppliers` | Supplier CRUD |
| `/api/customers` | Customer management |
| `/api/warehouses` | Warehouse CRUD |
| `/api/racks` | Rack management |
| `/api/inventory` | Inventory listing, low-stock, stock-in, stock-out, transfer, adjustment |
| `/api/stock-movements` | Stock movement audit trail |
| `/api/orders` | Orders CRUD |
| `/api/purchase-orders` | Purchase order management |
| `/api/sales-orders` | Sales order management |
| `/api/notifications` | Notifications feed, unread count, mark read, delete |
| `/api/ai` | AI assistant chat endpoint |

## Deployment Notes

- **Frontend (Vercel):** Set the Vercel **Root Directory** to `web` so `web/vercel.json` (which includes the SPA rewrite `/(.*) -> /index.html`) is applied. Set `VITE_API_BASE_URL` to your deployed backend URL including the `/api` suffix (e.g., `https://<backend-host>/api`).
- **Backend (Render / Railway):** Set `JWT_SECRET`, `DATABASE_URL` (for persistent storage), and `FRONTEND_URL` (for CORS). Note that the backend health endpoint is `/health`.

## Additional Documentation

- [Architecture Guide](docs/architecture.md)
- [Development Guide](docs/development-guide.md)
- [Database Notes](database/README.md)
- [ML Service README](ml-service/README.md)
