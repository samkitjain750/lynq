import { execute, newId, query, queryOne } from "../lib/db.js";
import type { SavedThemeRow } from "./types.js";

export type SavedThemeFields = {
  name: string;
  background_color: string;
  background_gradient: string | null;
  background_image: string | null;
  background_position?: string | null;
  button_style: string;
  button_radius: number;
  button_shadow: string;
  button_color: string;
  button_text_color: string;
  font_family: string;
  text_color: string;
  avatar_shape: string;
  brand_logo?: string | null;
};

export async function listSavedThemes(userId: string) {
  return query<SavedThemeRow>(
    "SELECT * FROM saved_themes WHERE user_id = ? ORDER BY created_at DESC",
    [userId],
  );
}

export async function findSavedTheme(userId: string, id: string) {
  return queryOne<SavedThemeRow>(
    "SELECT * FROM saved_themes WHERE user_id = ? AND id = ?",
    [userId, id],
  );
}

export async function createSavedTheme(userId: string, fields: SavedThemeFields) {
  const id = newId();
  await execute(
    `INSERT INTO saved_themes (
      id, user_id, name, background_color, background_gradient, background_image, background_position,
      button_style, button_radius, button_shadow, button_color, button_text_color,
      font_family, text_color, avatar_shape, brand_logo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, userId, fields.name, fields.background_color, fields.background_gradient, fields.background_image,
      fields.background_position ?? "50% 50%",
      fields.button_style, fields.button_radius, fields.button_shadow, fields.button_color, fields.button_text_color,
      fields.font_family, fields.text_color, fields.avatar_shape, fields.brand_logo ?? null,
    ],
  );
  return (await findSavedTheme(userId, id))!;
}

export async function deleteSavedTheme(userId: string, id: string) {
  const result = await execute("DELETE FROM saved_themes WHERE user_id = ? AND id = ?", [userId, id]);
  return result.affectedRows > 0;
}

export async function countSavedThemes(userId: string) {
  const row = await queryOne<{ c: number }>(
    "SELECT COUNT(*) AS c FROM saved_themes WHERE user_id = ?",
    [userId],
  );
  return row?.c ?? 0;
}
