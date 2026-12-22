import { execute, newId, queryOne, type SqlParams } from "../lib/db.js";
import type { ThemeRow } from "./types.js";

export async function findThemeByUser(userId: string) {
  return queryOne<ThemeRow>("SELECT * FROM themes WHERE user_id = ?", [userId]);
}

export async function ensureTheme(userId: string) {
  let theme = await findThemeByUser(userId);
  if (!theme) {
    const id = newId();
    await execute("INSERT INTO themes (id, user_id) VALUES (?, ?)", [id, userId]);
    theme = await findThemeByUser(userId);
  }
  return theme!;
}

export async function upsertTheme(userId: string, fields: Partial<{
  preset: string;
  template_id: string;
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
  show_footer?: number | boolean;
  show_forms?: number | boolean;
  show_contact_card?: number | boolean;
}>) {
  const existing = await findThemeByUser(userId);
  if (!existing) {
    const id = newId();
    await execute(
      `INSERT INTO themes (id, user_id, preset, template_id, background_color, background_gradient, background_image, background_position,
        button_style, button_radius, button_shadow, button_color, button_text_color, font_family, text_color, avatar_shape, brand_logo, show_footer, show_forms, show_contact_card)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, userId,
        fields.preset ?? "light",
        fields.template_id ?? "blank_profile",
        fields.background_color ?? "#ffffff",
        fields.background_gradient ?? null,
        fields.background_image ?? null,
        fields.background_position ?? "50% 50%",
        fields.button_style ?? "fill",
        fields.button_radius ?? 12,
        fields.button_shadow ?? "soft",
        fields.button_color ?? "#000000",
        fields.button_text_color ?? "#ffffff",
        fields.font_family ?? "Inter",
        fields.text_color ?? "#000000",
        fields.avatar_shape ?? "circle",
        fields.brand_logo ?? null,
        fields.show_footer ?? 1,
        fields.show_forms ?? 1,
        fields.show_contact_card ?? 1,
      ],
    );
    return (await findThemeByUser(userId))!;
  }

  const sets: string[] = [];
  const params: SqlParams = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      const isBoolField = key === "show_footer" || key === "show_forms" || key === "show_contact_card";
      const v = isBoolField && typeof value === "boolean" ? (value ? 1 : 0) : value;
      params.push(v as SqlParams[number]);
    }
  }
  if (sets.length > 0) {
    params.push(userId);
    await execute(`UPDATE themes SET ${sets.join(", ")} WHERE user_id = ?`, params);
  }
  return (await findThemeByUser(userId))!;
}
