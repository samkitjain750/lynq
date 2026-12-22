#!/usr/bin/env bash
# Run every 5 min via cron if PM2 is unavailable. Restarts API when /api/health fails.
set -euo pipefail

export NVM_DIR="${NVM_DIR:-/home/ly-nq-api/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck disable=SC1090
  . "$NVM_DIR/nvm.sh"
fi

SITE="${HOME}/htdocs/api.ly-nq.it"
LOG="${HOME}/logs/api-watchdog.log"
INCIDENTS="${HOME}/logs/api-health-incidents.log"
mkdir -p "$(dirname "$LOG")"

if curl -sf --max-time 5 http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
  exit 0
fi

STAMP="$(date -Is)"
echo "$STAMP health check failed — restarting API" >>"$LOG"
echo "$STAMP health check failed (watchdog)" >>"$INCIDENTS"

if command -v pm2 >/dev/null 2>&1; then
  pm2 restart lynq-api >>"$LOG" 2>&1 || pm2 start "$SITE/ecosystem.cloudpanel.config.cjs" >>"$LOG" 2>&1
  exit 0
fi

NODE_BIN="$(command -v node 2>/dev/null || true)"
if [ -z "$NODE_BIN" ]; then
  NODE_BIN="$(ls /home/ly-nq-api/.nvm/versions/node/*/bin/node 2>/dev/null | tail -1)"
fi
if [ -z "$NODE_BIN" ] || [ ! -x "$NODE_BIN" ]; then
  echo "$(date -Is) node not found" >>"$LOG"
  exit 1
fi

fuser -k 3000/tcp 2>/dev/null || true
sleep 1
cd "$SITE"
nohup "$NODE_BIN" index.js >>"${HOME}/logs/node.log" 2>&1 &
