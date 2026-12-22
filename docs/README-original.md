# Linkly — Linktree Clone

A full-stack Linktree-style link-in-bio app built with React, Express, and MySQL.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, Axios, Recharts, DND Kit |
| Backend | Node.js, Express, TypeScript, mysql2, JWT, bcrypt, Multer, Zod |
| Database | MySQL (manage with DBeaver) |

## Project structure

```
├── backend/                 # Express API
│   ├── database/            # MySQL schema and migrations
│   ├── scripts/init-db.mjs
│   └── src/
├── frontend/                # React SPA (Vite)
│   └── src/
├── README.md
└── SETUP.md                 # Local setup walkthrough
```

## Setup

See **[SETUP.md](./SETUP.md)** for the full DBeaver + MySQL guide.

### Backend

```bash
cd backend
npm install
npm run db:init
npm run dev
```

API runs at `http://localhost:3011`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173`. Vite proxies `/api` and `/uploads` to the backend.

### From project root

```bash
npm run dev:backend   # start API
npm run dev           # start frontend
npm run db:init       # initialize database
```

## User flow

1. Visit `/` → landing page
2. Register at `/register` with username, email, password
3. Redirected to `/admin/links`
4. Add links, customize appearance, view analytics
5. Public profile at `/{username}` (e.g. `/samkit`)

## API endpoints

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/auth/register` | No |
| POST | `/api/auth/login` | No |
| POST | `/api/auth/logout` | No |
| POST | `/api/auth/refresh` | Cookie |
| GET | `/api/users/profile` | Yes |
| PUT | `/api/users/profile` | Yes |
| GET/POST/PUT/DELETE | `/api/links` | Yes |
| POST | `/api/links/reorder` | Yes |
| GET/PUT | `/api/themes` | Yes |
| GET/POST/PUT/DELETE | `/api/socials` | Yes |
| GET | `/api/analytics` | Yes |
| GET | `/api/public/profile/:username` | No |
| POST | `/api/upload` | Yes |

## Deployment

### Backend

1. Set production env vars (`DATABASE_URL`, `JWT_*`, `FRONTEND_URL`, `API_URL`).
2. `npm run build && npm start`
3. Run `backend/database/mysql-schema.sql` on your production MySQL instance.

### Frontend

1. Set `VITE_API_URL` to your API origin (e.g. `https://api.yourdomain.com`).
2. `npm run build`
3. Serve `frontend/dist/` with Nginx, Vercel, or Netlify.

## Notes

- Database access uses **mysql2** with raw SQL — no ORM.
- File uploads are stored locally in `backend/uploads/` (use S3 in production).
- Forgot-password is a placeholder; change password from Settings after login.
