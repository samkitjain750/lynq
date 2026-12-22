import "dotenv/config";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";
import { randomUUID } from "crypto";

const email = process.env.SUPER_ADMIN_EMAIL ?? "superadmin@lynq.local";
const username = process.env.SUPER_ADMIN_USERNAME ?? "superadmin";
const password = process.env.SUPER_ADMIN_PASSWORD;

if (!password || password.length < 12) {
  console.error("Set SUPER_ADMIN_PASSWORD (min 12 chars) before running this script.");
  process.exit(1);
}

function parseDatabaseUrl(urlStr) {
  const url = new URL(urlStr);
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
  };
}

const cfg = parseDatabaseUrl(process.env.DATABASE_URL ?? "mysql://root@localhost:3306/lynq");
const conn = await mysql.createConnection({
  host: cfg.host,
  port: cfg.port,
  user: cfg.user,
  password: cfg.password,
  database: cfg.database,
});

const hash = await bcrypt.hash(password, 12);
const [rows] = await conn.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
const existing = rows[0];

if (existing) {
  await conn.query(
    "UPDATE users SET username = ?, password = ?, role = 'super_admin', display_name = 'Super Admin' WHERE id = ?",
    [username, hash, existing.id],
  );
} else {
  const id = randomUUID();
  const themeId = randomUUID();
  await conn.query(
    `INSERT INTO users (id, username, email, password, display_name, contact_email, role)
     VALUES (?, ?, ?, ?, 'Super Admin', ?, 'super_admin')`,
    [id, username, email, hash, email],
  );
  await conn.query("INSERT INTO themes (id, user_id) VALUES (?, ?)", [themeId, id]);
}

await conn.end();
console.log(`Super admin ready for ${email}`);
