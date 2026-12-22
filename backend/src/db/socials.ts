import { execute, newId, query, queryOne, type SqlParams } from "../lib/db.js";
import type { SocialLinkRow } from "./types.js";

export async function listSocialsByUser(userId: string) {
  return query<SocialLinkRow>("SELECT * FROM social_links WHERE user_id = ? ORDER BY position ASC", [userId]);
}

export async function countSocialsByUser(userId: string) {
  const row = await queryOne<{ c: number }>("SELECT COUNT(*) AS c FROM social_links WHERE user_id = ?", [userId]);
  return row?.c ?? 0;
}

export async function findSocialByUserAndId(userId: string, id: string) {
  return queryOne<SocialLinkRow>("SELECT * FROM social_links WHERE id = ? AND user_id = ?", [id, userId]);
}

export async function createSocial(userId: string, platform: string, url: string, position: number) {
  const id = newId();
  await execute(
    "INSERT INTO social_links (id, user_id, platform, url, position) VALUES (?, ?, ?, ?, ?)",
    [id, userId, platform, url, position],
  );
  return (await queryOne<SocialLinkRow>("SELECT * FROM social_links WHERE id = ?", [id]))!;
}

export async function updateSocial(id: string, fields: Partial<{ url: string; active: boolean; position: number }>) {
  const sets: string[] = [];
  const params: SqlParams = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      params.push((key === "active" ? (value ? 1 : 0) : value) as SqlParams[number]);
    }
  }
  if (sets.length === 0) return queryOne<SocialLinkRow>("SELECT * FROM social_links WHERE id = ?", [id]);
  params.push(id);
  await execute(`UPDATE social_links SET ${sets.join(", ")} WHERE id = ?`, params);
  return queryOne<SocialLinkRow>("SELECT * FROM social_links WHERE id = ?", [id]);
}

export async function deleteSocial(id: string) {
  await execute("DELETE FROM social_links WHERE id = ?", [id]);
}

export async function deleteSocialsForUser(userId: string) {
  await execute("DELETE FROM social_links WHERE user_id = ?", [userId]);
}

export async function reorderSocials(userId: string, ids: string[]) {
  for (let position = 0; position < ids.length; position++) {
    await execute("UPDATE social_links SET position = ? WHERE id = ? AND user_id = ?", [position, ids[position], userId]);
  }
}

export async function listActiveSocials(userId: string) {
  return query<SocialLinkRow>("SELECT * FROM social_links WHERE user_id = ? AND active = 1 ORDER BY position ASC", [userId]);
}
