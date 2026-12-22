import { execute, newId, query, queryOne, type SqlParams } from "../lib/db.js";
import { isLinkPubliclyVisible } from "../lib/link-visibility.js";
import type { LinkRow } from "./types.js";

export async function listLinksByUser(userId: string) {
  return query<LinkRow>("SELECT * FROM links WHERE user_id = ? ORDER BY position ASC", [userId]);
}

export async function countLinksByUser(userId: string) {
  const row = await queryOne<{ c: number }>("SELECT COUNT(*) AS c FROM links WHERE user_id = ?", [userId]);
  return row?.c ?? 0;
}

export async function findLinkById(id: string) {
  return queryOne<LinkRow>("SELECT * FROM links WHERE id = ?", [id]);
}

export async function findLinkByUserAndId(userId: string, id: string) {
  return queryOne<LinkRow>("SELECT * FROM links WHERE id = ? AND user_id = ?", [id, userId]);
}

export async function findLinkByUserAndSlug(userId: string, slug: string) {
  const link = await queryOne<LinkRow>(
    "SELECT * FROM links WHERE user_id = ? AND slug = ? AND active = 1",
    [userId, slug],
  );
  if (!link || !isLinkPubliclyVisible(link)) return null;
  return link;
}

export async function createLink(data: {
  userId: string;
  title: string;
  url: string;
  thumbnail: string | null;
  thumbnailFit?: "cover" | "contain";
  mapsDisplay?: "embed" | "button";
  slug: string;
  description: string | null;
  active: boolean;
  featured: boolean;
  position: number;
  scheduledAt: Date | null;
  scheduledEndAt: Date | null;
}) {
  const id = newId();
  await execute(
    `INSERT INTO links (id, user_id, title, url, thumbnail, thumbnail_fit, maps_display, slug, description, active, featured, position, scheduled_at, scheduled_end_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.userId,
      data.title,
      data.url,
      data.thumbnail,
      data.thumbnailFit ?? "contain",
      data.mapsDisplay ?? "embed",
      data.slug,
      data.description,
      data.active ? 1 : 0,
      data.featured ? 1 : 0,
      data.position,
      data.scheduledAt,
      data.scheduledEndAt,
    ],
  );
  return (await findLinkById(id))!;
}

export async function updateLink(id: string, fields: Partial<{
  title: string;
  url: string;
  thumbnail: string | null;
  thumbnail_fit: "cover" | "contain";
  maps_display: "embed" | "button";
  slug: string | null;
  description: string | null;
  active: boolean;
  featured: boolean;
  scheduled_at: Date | null;
  scheduled_end_at: Date | null;
  schedule_weekdays: number[] | null;
  schedule_daily_start: string | null;
  schedule_daily_end: string | null;
}>) {
  const sets: string[] = [];
  const params: SqlParams = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      if (key === "active" || key === "featured") params.push(value ? 1 : 0);
      else if (key === "schedule_weekdays") params.push(value ? JSON.stringify(value) : null);
      else params.push(value as SqlParams[number]);
    }
  }
  if (sets.length === 0) return findLinkById(id);
  params.push(id);
  await execute(`UPDATE links SET ${sets.join(", ")} WHERE id = ?`, params);
  return findLinkById(id);
}

export async function deleteLink(id: string) {
  await execute("DELETE FROM links WHERE id = ?", [id]);
}

export async function deleteLinksForUser(userId: string) {
  await execute("DELETE FROM links WHERE user_id = ?", [userId]);
}

export async function reorderLinks(userId: string, ids: string[]) {
  for (let position = 0; position < ids.length; position++) {
    await execute("UPDATE links SET position = ? WHERE id = ? AND user_id = ?", [position, ids[position], userId]);
  }
}

export async function listActiveLinksForProfile(userId: string) {
  const rows = await query<LinkRow>(
    "SELECT * FROM links WHERE user_id = ? AND active = 1 ORDER BY position ASC",
    [userId],
  );
  return rows.filter((row) => isLinkPubliclyVisible(row));
}

export async function incrementLinkClick(linkId: string) {
  await execute("UPDATE links SET click_count = click_count + 1 WHERE id = ?", [linkId]);
}

export async function listLinksForAnalytics(userId: string) {
  return query<Pick<LinkRow, "id" | "title" | "click_count">>(
    "SELECT id, title, click_count FROM links WHERE user_id = ? ORDER BY click_count DESC",
    [userId],
  );
}

export async function listActiveLinksWithUsername() {
  return query<LinkRow & { username: string }>(
    `SELECT l.*, u.username
     FROM links l
     INNER JOIN users u ON u.id = l.user_id
     WHERE l.active = 1 AND u.role != 'super_admin' AND l.slug IS NOT NULL AND l.slug != ''`,
  );
}
