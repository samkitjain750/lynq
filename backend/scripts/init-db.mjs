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

function stripComments(sql) {
  return sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
}

async function runSqlFile(conn, filePath, options = {}) {
  const raw = fs.readFileSync(filePath, "utf8");
  const statements = stripComments(raw)
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const statement of statements) {
    if (options.skipDatabaseSwitch) {
      const upper = statement.toUpperCase();
      if (upper.startsWith("CREATE DATABASE") || upper.startsWith("USE ")) continue;
    }
    await conn.query(statement);
  }
}

async function ensureMigrationsTable(conn) {
  await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255) NOT NULL UNIQUE,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`);
}

async function getAppliedMigrations(conn) {
  const [rows] = await conn.query(`SELECT filename FROM schema_migrations`);
  return new Set(rows.map((r) => r.filename));
}

async function markMigration(conn, filename) {
  await conn.query(`INSERT IGNORE INTO schema_migrations (filename) VALUES (?)`, [filename]);
}

const cfg = parseDatabaseUrl(process.env.DATABASE_URL ?? "mysql://root@localhost:3306/lynq");

const conn = await mysql.createConnection({
  host: cfg.host,
  port: cfg.port,
  user: cfg.user,
  password: cfg.password,
  multipleStatements: true,
});

await conn.query(
  `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
);
await conn.query(`USE \`${cfg.database}\``);

await runSqlFile(conn, path.join(root, "database/mysql-schema.sql"), { skipDatabaseSwitch: true });

await ensureMigrationsTable(conn);
const applied = await getAppliedMigrations(conn);

const migrationsDir = path.join(root, "database/migrations");
if (fs.existsSync(migrationsDir)) {
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`Skipped migration (recorded): ${file}`);
      continue;
    }
    try {
      await runSqlFile(conn, path.join(migrationsDir, file));
      await markMigration(conn, file);
      console.log(`Applied migration: ${file}`);
    } catch (err) {
      if (err.code === "ER_DUP_FIELDNAME") {
        await markMigration(conn, file);
        console.log(`Skipped migration (already applied): ${file}`);
      } else {
        throw err;
      }
    }
  }
}

await conn.end();
console.log("Database ready:", cfg.database);
