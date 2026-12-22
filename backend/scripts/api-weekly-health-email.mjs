/**
 * Weekly API health report — sends email only if the API was unhealthy in the last 7 days
 * or is unhealthy right now. Requires API_ALERT_EMAIL plus Resend or SMTP in .env.
 */
import "dotenv/config";
import fs from "fs";
import nodemailer from "nodemailer";
import os from "os";
import path from "path";

const DAYS = 7;
const HEALTH_LOCAL = process.env.API_HEALTH_URL ?? "http://127.0.0.1:3000/api/health";
const HEALTH_PUBLIC = process.env.API_URL
  ? `${process.env.API_URL.replace(/\/$/, "")}/api/health`
  : "https://api.ly-nq.it/api/health";

const incidentsPath =
  process.env.API_HEALTH_INCIDENTS_LOG ??
  path.join(os.homedir(), "logs", "api-health-incidents.log");

function parseIncidentTime(line) {
  const m = line.match(/^(\d{4}-\d{2}-\d{2}T[\d:.+-]+Z?|\d{4}-\d{2}-\d{2} [^\s]+)/);
  if (!m) return null;
  const t = Date.parse(m[1]);
  return Number.isNaN(t) ? null : t;
}

function readRecentIncidents() {
  if (!fs.existsSync(incidentsPath)) return [];
  const cutoff = Date.now() - DAYS * 24 * 60 * 60 * 1000;
  const lines = fs.readFileSync(incidentsPath, "utf8").split("\n").filter(Boolean);
  return lines.filter((line) => {
    const t = parseIncidentTime(line);
    return t !== null && t >= cutoff;
  });
}

async function checkHealth(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { ok: false, detail: `HTTP ${res.status}` };
    const body = await res.text();
    if (body.includes('"ok":true') || body.includes('"ok": true')) return { ok: true, detail: "ok" };
    return { ok: false, detail: body.slice(0, 120) };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

async function sendViaResend({ to, subject, text }) {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  const from = process.env.RESEND_FROM?.trim() ?? "LYNQ API <onboarding@resend.dev>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Resend failed (${res.status}): ${err}`);
  }
  return true;
}

async function sendViaSmtp({ to, subject, text }) {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return false;
  const port = Number(process.env.SMTP_PORT ?? 587);
  const user = (process.env.SMTP_USER ?? process.env.EMAIL_USER)?.trim();
  const pass = (process.env.SMTP_PASS ?? process.env.EMAIL_PASS)?.trim();
  const from =
    (process.env.SMTP_FROM ?? process.env.EMAIL_FROM)?.trim() ?? user ?? "lynq-api@ly-nq.it";

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user && pass ? { user, pass } : undefined,
  });

  await transporter.sendMail({ from, to, subject, text });
  return true;
}

async function sendAlert(payload) {
  if (await sendViaResend(payload)) return;
  if (await sendViaSmtp(payload)) return;
  throw new Error(
    "Configure RESEND_API_KEY or SMTP_HOST (+ SMTP_USER/SMTP_PASS) in .env to send alert emails.",
  );
}

const forceSend = process.argv.includes("--force");
const to = (process.env.API_ALERT_EMAIL ?? process.env.EMAIL_USER)?.trim();
if (!to) {
  console.error("Set API_ALERT_EMAIL (or EMAIL_USER) — skipping weekly health email.");
  process.exit(0);
}

const incidents = readRecentIncidents();
const local = await checkHealth(HEALTH_LOCAL);
const public_ = await checkHealth(HEALTH_PUBLIC);
const currentlyUnhealthy = !local.ok || !public_.ok;

if (!forceSend && incidents.length === 0 && !currentlyUnhealthy) {
  console.log("API healthy all week — no email sent. (Use --force to test SMTP.)");
  process.exit(0);
}

const subject = currentlyUnhealthy
  ? "[LYNQ] API is unhealthy — weekly alert"
  : `[LYNQ] API had ${incidents.length} incident(s) this week`;

const lines = [
  "LYNQ API health report (last 7 days)",
  "",
  `Generated: ${new Date().toISOString()}`,
  "",
  "Current status:",
  `  Local (${HEALTH_LOCAL}): ${local.ok ? "healthy" : "UNHEALTHY"} — ${local.detail}`,
  `  Public (${HEALTH_PUBLIC}): ${public_.ok ? "healthy" : "UNHEALTHY"} — ${public_.detail}`,
  "",
  `Watchdog incidents logged: ${incidents.length}`,
];

if (incidents.length > 0) {
  lines.push("", "Recent incidents:");
  for (const row of incidents.slice(-20)) {
    lines.push(`  • ${row}`);
  }
  if (incidents.length > 20) {
    lines.push(`  … and ${incidents.length - 20} more`);
  }
}

lines.push(
  "",
  "When users see CORS errors in the browser, the API is usually down (502), not a CORS misconfiguration.",
  "",
  "On the server:",
  "  pm2 status",
  "  pm2 logs lynq-api --lines 50",
  "  tail ~/logs/api-watchdog.log",
  "",
  "Public check: curl -sf https://api.ly-nq.it/api/health",
);

await sendAlert({ to, subject, text: lines.join("\n") });
console.log(`Weekly alert sent to ${to}`);
