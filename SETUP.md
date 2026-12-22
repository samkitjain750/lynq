# Linkly — Local Setup Guide (DBeaver + MySQL)

Follow these steps to run Linkly on your machine.

## Prerequisites

- **Node.js 20+**
- **MySQL 8+** (Homebrew: `brew install mysql && brew services start mysql`)
- **DBeaver** (optional — for visual DB management)

---

## Step 1: MySQL database

### Option A — Command line (fastest)

```bash
cd backend
npm install
npm run db:init
```

This creates the `linkly` database and all tables.

### Option B — DBeaver

1. Open **DBeaver** → **New Database Connection** → **MySQL**
2. Settings:
   - Host: `localhost`
   - Port: `3306`
   - Username: `root`
   - Password: *(leave empty if you use Homebrew MySQL with no password)*
3. Click **Test Connection** → **Finish**
4. Open SQL Editor and run the full contents of:
   - `backend/database/mysql-schema.sql`
5. If upgrading an older install, also run:
   - `backend/database/migrations/001_add_scheduled_end_at.sql`

You should see tables: `users`, `links`, `social_links`, `themes`, `profile_views`, `link_clicks`, `refresh_tokens`.

---

## Step 2: Backend environment

Edit `backend/.env`:

```env
DATABASE_URL="mysql://root@localhost:3306/linkly"
```

If your MySQL has a password:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/linkly"
```

Start the API:

```bash
cd backend
npm run dev
```

API runs at **http://localhost:3011**

Test health: `curl http://localhost:3011/api/health` → `{"ok":true}`

---

## Step 3: Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:5173**

Vite proxies `/api` and `/uploads` to the backend automatically.

---

## Step 4: Create your first user

1. Open **http://localhost:5173/register**
2. Fill in:
   - Full name: `Samkit Jain`
   - Username: `samkit`
   - Email: `you@example.com`
   - Password: `password123` (min 8 chars)
3. You land on **/admin/links**
4. Click **+ Add link** → title + URL → Save
5. Visit **http://localhost:5173/samkit** — your public page is live

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Access denied for user 'root'` | Update `DATABASE_URL` in `backend/.env` with correct password |
| `Unknown database 'linkly'` | Run `cd backend && npm run db:init` |
| API calls fail on frontend | Ensure backend is running on port 3011 |
| Port 3011 already in use | Change `PORT` in `backend/.env` and update `frontend/vite.config.ts` proxy target |
| Uploads 404 | Backend must be running; files go to `backend/uploads/` |
| `ER_DUP_FIELDNAME` on migration | Column already exists — safe to ignore |

---

## Daily dev workflow

Terminal 1:
```bash
cd backend && npm run dev
```

Terminal 2:
```bash
cd frontend && npm run dev
```

Or from the project root:
```bash
npm run dev:backend   # terminal 1
npm run dev           # terminal 2
```

---

## View data in DBeaver

1. Connect to `linkly` database
2. Browse tables:
   - `users` — accounts
   - `links` — user links
   - `profile_views` / `link_clicks` — analytics
3. Right-click table → **View Data**
