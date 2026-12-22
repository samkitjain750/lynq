import { execute, newId, queryOne } from "../lib/db.js";
import type { RefreshTokenRow } from "./types.js";

export async function createRefreshToken(userId: string, token: string, expiresAt: Date) {
  const id = newId();
  await execute(
    "INSERT INTO refresh_tokens (id, token, user_id, expires_at) VALUES (?, ?, ?, ?)",
    [id, token, userId, expiresAt],
  );
}

export async function findRefreshToken(token: string) {
  return queryOne<RefreshTokenRow>("SELECT * FROM refresh_tokens WHERE token = ?", [token]);
}

export async function migrateRefreshTokenHash(plainToken: string, hashedToken: string) {
  await execute("UPDATE refresh_tokens SET token = ? WHERE token = ?", [hashedToken, plainToken]);
}

export async function deleteRefreshToken(token: string) {
  await execute("DELETE FROM refresh_tokens WHERE token = ?", [token]);
}

export async function deleteAllRefreshTokensForUser(userId: string) {
  await execute("DELETE FROM refresh_tokens WHERE user_id = ?", [userId]);
}
