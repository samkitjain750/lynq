import mysql from "mysql2/promise";
import crypto from "crypto";
import { getDatabaseUrl } from "./env.js";

function parseDatabaseUrl(url: string): mysql.PoolOptions {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, "") || undefined,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: false,
  };
}

const pool = mysql.createPool(parseDatabaseUrl(getDatabaseUrl()));

export function newId() {
  return crypto.randomUUID();
}

export type SqlParams = (string | number | boolean | Date | null | Buffer)[];

export async function query<T>(sql: string, params: SqlParams = []): Promise<T[]> {
  const [rows] = await pool.query(sql, params);
  return rows as T[];
}

export async function queryOne<T>(sql: string, params: SqlParams = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function execute(sql: string, params: SqlParams = []): Promise<mysql.ResultSetHeader> {
  const [result] = await pool.execute(sql, params);
  return result as mysql.ResultSetHeader;
}

export async function transaction<T>(fn: (conn: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export { pool };
