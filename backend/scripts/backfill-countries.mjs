/**
 * Backfill analytics country from stored IP (geoip-lite).
 * Safe to re-run — only updates rows where country is NULL/empty and ip is set.
 */
import "dotenv/config";
import { createRequire } from "module";
import mysql from "mysql2/promise";

const require = createRequire(import.meta.url);
const geoip = require("geoip-lite");

const REGION_NAMES = new Intl.DisplayNames(["en"], { type: "region" });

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

function countryFromIp(ip) {
  if (!ip) return null;
  if (
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip.startsWith("10.") ||
    ip.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  ) {
    return null;
  }
  try {
    const code = geoip.lookup(ip)?.country?.trim()?.toUpperCase();
    if (!code || code.length !== 2 || code === "XX") return null;
    return REGION_NAMES.of(code) ?? code;
  } catch {
    return null;
  }
}

const TABLES = ["profile_views", "link_clicks", "contact_saves"];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL missing");
    process.exit(1);
  }
  const conn = await mysql.createConnection(parseDatabaseUrl(url));
  let updated = 0;
  for (const table of TABLES) {
    const [rows] = await conn.query(
      `SELECT id, ip FROM ${table} WHERE ip IS NOT NULL AND ip != '' AND (country IS NULL OR country = '')`,
    );
    for (const row of rows) {
      const country = countryFromIp(row.ip);
      if (!country) continue;
      await conn.execute(`UPDATE ${table} SET country = ? WHERE id = ?`, [country, row.id]);
      updated += 1;
    }
    console.log(`${table}: scanned ${rows.length} null-country rows`);
  }
  await conn.end();
  console.log(`Backfilled country on ${updated} rows`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
