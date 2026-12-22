import { execute, newId, query, queryOne, type SqlParams } from "../lib/db.js";
import type { SubscribeSettingsRow, SubscriberRow } from "./types.js";

export async function findSettingsByUser(userId: string) {
  return queryOne<SubscribeSettingsRow>("SELECT * FROM subscribe_settings WHERE user_id = ?", [userId]);
}

export async function ensureSettings(userId: string) {
  let row = await findSettingsByUser(userId);
  if (!row) {
    const id = newId();
    await execute("INSERT INTO subscribe_settings (id, user_id) VALUES (?, ?)", [id, userId]);
    row = await findSettingsByUser(userId);
  }
  return row!;
}

export async function updateSettings(
  userId: string,
  fields: Partial<{ enabled: boolean; title: string; description: string | null; button_text: string }>,
) {
  await ensureSettings(userId);
  const sets: string[] = [];
  const params: SqlParams = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      params.push((key === "enabled" ? (value ? 1 : 0) : value) as SqlParams[number]);
    }
  }
  if (sets.length > 0) {
    params.push(userId);
    await execute(`UPDATE subscribe_settings SET ${sets.join(", ")} WHERE user_id = ?`, params);
  }
  return (await findSettingsByUser(userId))!;
}

export async function listSubscribers(userId: string) {
  return query<SubscriberRow>(
    "SELECT * FROM subscribers WHERE user_id = ? ORDER BY created_at DESC",
    [userId],
  );
}

export async function countSubscribers(userId: string) {
  const row = await queryOne<{ c: number }>("SELECT COUNT(*) AS c FROM subscribers WHERE user_id = ?", [userId]);
  return row?.c ?? 0;
}

export async function addSubscriber(userId: string, email: string) {
  const normalized = email.trim().toLowerCase();
  const existing = await queryOne<SubscriberRow>(
    "SELECT * FROM subscribers WHERE user_id = ? AND email = ?",
    [userId, normalized],
  );
  if (existing) return { row: existing, created: false };

  const id = newId();
  await execute("INSERT INTO subscribers (id, user_id, email) VALUES (?, ?, ?)", [id, userId, normalized]);
  const row = await queryOne<SubscriberRow>("SELECT * FROM subscribers WHERE id = ?", [id]);
  return { row: row!, created: true };
}

export async function deleteSubscriber(userId: string, subscriberId: string) {
  const result = await execute("DELETE FROM subscribers WHERE id = ? AND user_id = ?", [subscriberId, userId]);
  return result.affectedRows > 0;
}
