import "dotenv/config";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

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

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

const cfg = parseDatabaseUrl(process.env.DATABASE_URL ?? "mysql://root@localhost:3306/lynq");
const backupsDir = path.join(root, "backups");
fs.mkdirSync(backupsDir, { recursive: true });

const stamp = timestamp();
const sqlName = `${cfg.database}-${stamp}.sql`;
const zipName = `${cfg.database}-backup-${stamp}.zip`;
const sqlPath = path.join(backupsDir, sqlName);
const zipPath = path.join(backupsDir, zipName);

const dumpArgs = [
  "-h", cfg.host,
  "-P", String(cfg.port),
  "-u", cfg.user,
  "--single-transaction",
  "--routines",
  "--triggers",
  "--set-gtid-purged=OFF",
  cfg.database,
];

if (cfg.password) dumpArgs.splice(4, 0, `-p${cfg.password}`);

const sql = execFileSync("mysqldump", dumpArgs, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
fs.writeFileSync(sqlPath, sql, "utf8");

execFileSync("zip", ["-j", zipPath, sqlPath], { stdio: "inherit" });
fs.unlinkSync(sqlPath);

console.log(`Backup created: ${zipPath}`);
console.log(`Size: ${(fs.statSync(zipPath).size / 1024).toFixed(1)} KB`);
