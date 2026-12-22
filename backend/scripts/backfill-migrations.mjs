import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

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

await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(255) NOT NULL UNIQUE,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB`);

const [existing] = await conn.query(`SELECT COUNT(*) AS c FROM schema_migrations`);
if (existing[0].c > 0) {
  console.log("Migrations already tracked — backfill skipped");
  await conn.end();
  process.exit(0);
}

let userCount = 0;
try {
  const [rows] = await conn.query(`SELECT COUNT(*) AS c FROM users`);
  userCount = rows[0].c;
} catch {
  userCount = 0;
}

if (userCount === 0) {
  console.log("Fresh database — backfill skipped (migrations will run normally)");
  await conn.end();
  process.exit(0);
}

const migrationsDir = path.join(root, "database/migrations");
const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
for (const file of files) {
  await conn.query(`INSERT IGNORE INTO schema_migrations (filename) VALUES (?)`, [file]);
  console.log(`Recorded migration (no SQL run): ${file}`);
}

await conn.end();
console.log("Backfill complete — existing production data untouched");
