# ly-nq.it deployment

## Domains
| Role | URL |
|------|-----|
| Frontend | https://ly-nq.it |
| API | https://api.ly-nq.it |

## Database (CloudPanel)
- **Database:** `lynq`
- **User:** create a dedicated DB user in CloudPanel (do not commit credentials to git)
- **Connection:** set `DATABASE_URL` in `api.ly-nq.it` `.env` only

## One-time CloudPanel setup

### 1. SSH keys for deploy
Add these public keys in CloudPanel → SSH → Authorized keys for **both** site users:

**ly-nq** (frontend) — paste your deploy public key

**ly-nq-api** (backend) — paste your deploy public key

### 2. Backend `.env`
On **api.ly-nq.it**, create `.env` from `backend/.env.production.example`.

Copy `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` from the old API `.env` if you want existing logins to keep working.

### 3. API reverse proxy
CloudPanel → **api.ly-nq.it** → Node.js site proxies to **port 3000** by default (deploy script uses `PORT=3000`).

### 4. Frontend SPA routing (required for custom 404 pages)

Unknown profile URLs (e.g. `/vjenterprises`) need nginx to serve `index.html` instead of the default nginx 404.

**CloudPanel → ly-nq.it → Vhost** — add **above** `{{settings}}`:

```
include /home/ly-nq/htdocs/ly-nq.it/lynq-spa.conf;
```

Save, then test `https://ly-nq.it/some-unknown-user`. You should see the branded LYNQ 404 page.

Full details: `deploy/cloudpanel-vhost-spa.txt`

### 5. Deploy
```bash
# build locally, then rsync frontend/dist and backend to the server over SSH
```

Deploy uses **PM2** (`lynq-api`) instead of bare `nohup`, so the API restarts automatically if Node crashes. A **cron watchdog** hits `http://127.0.0.1:3000/api/health` every 5 minutes and restarts the app if it fails (covers failed deploys and edge cases).

**After a server reboot**, PM2 may not start until you run once (as `lynq-backend`):

```bash
export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh"
cd ~/htdocs/api.ly-nq.it && pm2 resurrect
```

If `pm2 resurrect` says no processes, run: `pm2 start ecosystem.cloudpanel.config.cjs && pm2 save`

For reboot auto-start (one-time, needs root/sudo on the VPS):

```bash
pm2 startup
# run the command it prints, then:
pm2 save
```

**Quick checks**

| Check | Command (on server) |
|-------|---------------------|
| API health | `curl -sf http://127.0.0.1:3000/api/health` |
| PM2 status | `pm2 status` |
| Logs | `pm2 logs lynq-api --lines 50` |
| Watchdog log | `tail ~/logs/api-watchdog.log` |
| Incident log | `tail ~/logs/api-health-incidents.log` |

### Weekly unhealthy API email

In **api.ly-nq.it** `.env`, set `API_ALERT_EMAIL` and either **Resend** (`RESEND_API_KEY`) or **SMTP** (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`).

Every **Monday at 09:00** (server time), `scripts/api-weekly-health-email.mjs` runs. It sends email **only if**:

- the watchdog logged at least one failed health check in the last 7 days, **or**
- the API is unhealthy when the job runs.

If the week was clean, no email is sent.

Test manually on the server:

```bash
cd ~/htdocs/api.ly-nq.it && node scripts/api-weekly-health-email.mjs
```

Log: `~/logs/api-weekly-health.log`

## Migrate data from old `linkly` database (optional)
If you had users/links on the old database:
```bash
mysqldump -u linkly -p linkly > linkly-backup.sql
mysql -u admin -p lynq < linkly-backup.sql
```
Then run `node scripts/init-db.mjs` on the server (safe — only adds missing tables/columns).
