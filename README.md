# 🏭 Warehouse Management System

A complete warehouse management system built with **FastAPI** (backend) + **React** (frontend) + **SQLite** (database).

## Features

- **🔐 Authentication** — JWT-based login with admin/operator roles
- **📦 Item Management** — CRUD for product catalog (SKU, name, category, UOM)
- **📍 Location Tracking** — Manage warehouse locations (aisle → rack → shelf → bin)
- **📋 Inventory Tracking** — Track stock by item, location, lot number, and expiration date
- **🚚 FIFO Shipments** — "Next Out" view sorted by expiration date (oldest first)
- **⚠️ Expiration Dashboard** — See what's expiring soon at a glance
- **📊 Dashboard** — Summary cards, inventory status breakdown, expiring items
- **🔄 Transaction Log** — Every stock in/out/move is recorded automatically

## Quick Start

### Option 1: Docker (Recommended)

```bash
docker compose up --build
```

Then open **http://localhost** in your browser.

### Option 2: Run Locally

**Backend:**

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python -c "from app.seed import seed; seed()"   # Create default admin user
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Or use the convenience script:

```bash
cd backend
chmod +x start.sh
./start.sh
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser.

## Default Login

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | Admin |

> The admin user is created automatically on first startup via a seed script.

## API Documentation

Once the backend is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── core/          # Config, security (JWT, hashing), deps
│   │   ├── models/        # SQLAlchemy models
│   │   ├── routers/       # API endpoints
│   │   ├── schemas/       # Pydantic request/response schemas
│   │   ├── database.py    # DB connection
│   │   ├── seed.py        # Default admin user seeder
│   │   └── main.py        # FastAPI app entry point
│   ├── start.sh           # Convenience startup script
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/           # API client modules
│   │   ├── components/    # Shared components (Layout)
│   │   ├── pages/         # Page components
│   │   ├── App.jsx        # Router & app shell
│   │   └── main.jsx       # Entry point
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

## How It Works

### Inventory Flow
1. **Create Items** — Define your product catalog (SKU, name, category)
2. **Create Locations** — Set up your warehouse layout (Aisle-Rack-Shelf-Bin)
3. **Add Stock** — Receive inventory with lot numbers and expiration dates
4. **Move Stock** — Transfer items between locations (logged automatically)
5. **Ship Out** — Use the "Next Out" FIFO view to pick expiring-first items

### Expiration Tracking
- Items with expiration dates are sorted by FIFO (First Expired, First Out)
- The dashboard shows items expiring within 30 days
- Expired items are highlighted in red throughout the UI
