import jwt from "jsonwebtoken";
import crypto from "crypto";
import * as tokens from "../db/tokens.js";
import { getAccessSecret } from "./env.js";

const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES ?? "15m";

export type TokenPayload = { userId: string };

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signAccessToken(userId: string) {
  return jwt.sign({ userId } satisfies TokenPayload, getAccessSecret(), {
    expiresIn: ACCESS_EXPIRES as jwt.SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, getAccessSecret()) as TokenPayload;
}

export async function createRefreshToken(userId: string) {
  const token = crypto.randomBytes(48).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);
  await tokens.createRefreshToken(userId, hashToken(token), expiresAt);
  return token;
}

export async function verifyRefreshToken(token: string) {
  const hashed = hashToken(token);
  let row = await tokens.findRefreshToken(hashed);
  if (!row) {
    row = await tokens.findRefreshToken(token);
    if (row) await tokens.migrateRefreshTokenHash(token, hashed);
  }
  if (!row || row.expires_at < new Date()) return null;
  return { userId: row.user_id };
}

export async function revokeRefreshToken(token: string) {
  await tokens.deleteRefreshToken(hashToken(token));
  await tokens.deleteRefreshToken(token);
}

export async function revokeAllRefreshTokensForUser(userId: string) {
  await tokens.deleteAllRefreshTokensForUser(userId);
}
