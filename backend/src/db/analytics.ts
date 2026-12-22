import { execute, newId, query, transaction } from "../lib/db.js";

export async function recordProfileView(userId: string, meta: { ip: string | null; country: string | null; device: string; browser: string }) {
  await execute(
    "INSERT INTO profile_views (id, user_id, ip, country, device, browser) VALUES (?, ?, ?, ?, ?, ?)",
    [newId(), userId, meta.ip, meta.country, meta.device, meta.browser],
  );
}

export async function recordLinkClick(linkId: string, userId: string, meta: { ip: string | null; country: string | null; device: string; browser: string }) {
  await transaction(async (conn) => {
    await conn.execute(
      "INSERT INTO link_clicks (id, link_id, user_id, ip, country, device, browser) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [newId(), linkId, userId, meta.ip, meta.country, meta.device, meta.browser],
    );
    await conn.execute("UPDATE links SET click_count = click_count + 1 WHERE id = ?", [linkId]);
  });
}

export async function recordContactSave(
  userId: string,
  meta: { ip: string | null; country: string | null; device: string; browser: string },
) {
  await execute(
    "INSERT INTO contact_saves (id, user_id, ip, country, device, browser) VALUES (?, ?, ?, ?, ?, ?)",
    [newId(), userId, meta.ip, meta.country, meta.device, meta.browser],
  );
}

export async function getProfileViewsSince(userId: string, since: Date) {
  return query<{ created_at: Date; country: string | null; device: string | null }>(
    "SELECT created_at, country, device FROM profile_views WHERE user_id = ? AND created_at >= ?",
    [userId, since],
  );
}

export async function getLinkClicksSince(userId: string, since: Date) {
  return query<{ created_at: Date; country: string | null; device: string | null; link_id: string }>(
    "SELECT created_at, country, device, link_id FROM link_clicks WHERE user_id = ? AND created_at >= ?",
    [userId, since],
  );
}

export async function getContactSavesSince(userId: string, since: Date) {
  return query<{ created_at: Date; country: string | null; device: string | null }>(
    "SELECT created_at, country, device FROM contact_saves WHERE user_id = ? AND created_at >= ?",
    [userId, since],
  );
}
