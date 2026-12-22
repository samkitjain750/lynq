# LYNQ — Link-in-Bio & Digital Business Card SaaS

> A "digital headquarters" for creators and businesses: link-in-bio pages, digital contact cards, QR codes, analytics and CRM in one platform.

**Live demo:** https://ly-nq.it

LYNQ is a full-stack SaaS platform where users create a public profile page with their links, socials and a digital contact card. It includes a QR studio, drag-and-drop page builder, analytics, and platform modules for partners, referrals, CRM and billing, plus a super-admin control center.

## Key features

- **Public profile pages** at `ly-nq.it/{username}` with themes, templates and custom sections.
- **Digital contact card** with vCard download and contact-save tracking.
- **QR Studio:** customizable QR codes with logos, colors and showcase QR.
- **Drag-and-drop link builder** and appearance editor.
- **Analytics dashboard** (views, clicks) built with Recharts.
- **Platform modules:** partner portal, referral commissions ledger, CRM, billing/subscriptions.
- **AI card scanner:** turns photos of visiting cards into profiles using OpenAI vision (restricted to authorized accounts).
- **Super-admin portal** for users, plans and platform settings.
- **Auth & security:** JWT access/refresh tokens, bcrypt password hashing, forced password change, account export/delete.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, Recharts, DND Kit |
| Backend | Node.js, Express, TypeScript, mysql2, JWT, bcrypt, Multer, Zod, Sharp, Nodemailer |
| AI | OpenAI Vision (card scanner) |
| Database | MySQL |
| Deployment | CloudPanel, PM2, nginx |

## Project structure

```
frontend/    React SPA (landing, auth, dashboard, public profiles)
backend/     Express API, MySQL schema + migrations, scripts
brand/       Logos, icons, brand guidelines
deploy/      nginx / CloudPanel vhost and PM2 configs
docs/        Notes
```

## Local setup

```bash
# 1. Backend
cd backend
cp .env.example .env          # set DATABASE_URL and JWT secrets
npm install
npm run db:init               # creates the database and tables
npm run dev                   # API on http://localhost:3011

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                   # app on http://localhost:5173
```

Or from the project root: `npm run dev:backend`, `npm run dev`, `npm run db:init`.

Detailed guide: [SETUP.md](SETUP.md) · Project notes: [docs/PROJECT_OVERVIEW.txt](docs/PROJECT_OVERVIEW.txt)

## Author

Built by **Samkit Jain**.
