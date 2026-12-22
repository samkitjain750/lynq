import { execute, newId, query, queryOne, type SqlParams } from "../lib/db.js";
import { sectionKeysForTemplate, labelForSectionType } from "../lib/section-types.js";
import type { ProfileSectionRow } from "./types.js";

export async function listSectionsByUser(userId: string) {
  return query<ProfileSectionRow>(
    "SELECT * FROM profile_sections WHERE user_id = ? ORDER BY position ASC",
    [userId],
  );
}

export async function deleteSectionsForUser(userId: string) {
  await execute("DELETE FROM profile_sections WHERE user_id = ?", [userId]);
}

export async function seedSectionsForTemplate(userId: string, templateId: string) {
  await deleteSectionsForUser(userId);
  const keys = sectionKeysForTemplate(templateId);
  await seedSectionsForKeys(userId, keys);
}

export async function seedSectionsForKeys(userId: string, keys: string[]) {
  await deleteSectionsForUser(userId);
  for (let i = 0; i < keys.length; i++) {
    const sectionType = keys[i]!;
    await execute(
      `INSERT INTO profile_sections (id, user_id, section_type, position, visible, title)
       VALUES (?, ?, ?, ?, 1, ?)`,
      [newId(), userId, sectionType, i, labelForSectionType(sectionType)],
    );
  }
}

export async function syncMissingSections(userId: string, templateId: string) {
  const rows = await listSectionsByUser(userId);
  if (rows.length === 0) return rows;

  const keys = sectionKeysForTemplate(templateId);
  const existing = new Set(rows.map((r) => r.section_type));
  const missing = keys.filter((k) => !existing.has(k));
  if (missing.length === 0) return rows;

  for (const sectionType of missing) {
    const templateIndex = keys.indexOf(sectionType);
    await execute(
      "UPDATE profile_sections SET position = position + 1 WHERE user_id = ? AND position >= ?",
      [userId, templateIndex],
    );
    await execute(
      `INSERT INTO profile_sections (id, user_id, section_type, position, visible, title)
       VALUES (?, ?, ?, ?, 1, ?)`,
      [newId(), userId, sectionType, templateIndex, labelForSectionType(sectionType)],
    );
  }
  return listSectionsByUser(userId);
}

export async function ensureSections(userId: string, templateId = "blank_profile") {
  const rows = await listSectionsByUser(userId);
  // card-scanner sections are seeded from extracted card data, not a static template list
  if (templateId === "card-scanner") {
    return rows;
  }
  if (rows.length === 0) {
    await seedSectionsForTemplate(userId, templateId);
    return listSectionsByUser(userId);
  }
  await syncMissingSections(userId, templateId);
  return listSectionsByUser(userId);
}

export async function replaceSections(
  userId: string,
  sections: Array<{
    section_type: string;
    position: number;
    visible: boolean;
    title?: string | null;
    config?: Record<string, unknown> | null;
  }>,
) {
  await deleteSectionsForUser(userId);
  for (const s of sections) {
    await execute(
      `INSERT INTO profile_sections (id, user_id, section_type, position, visible, title, config)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        userId,
        s.section_type,
        s.position,
        s.visible ? 1 : 0,
        s.title ?? labelForSectionType(s.section_type),
        s.config ? JSON.stringify(s.config) : null,
      ],
    );
  }
  return listSectionsByUser(userId);
}
