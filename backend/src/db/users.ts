import { execute, newId, query, queryOne, type SqlParams } from "../lib/db.js";
import type { UserRow } from "./types.js";
import { normalizeEmail } from "../lib/normalize-email.js";

export async function findUserById(id: string) {
  return queryOne<UserRow>("SELECT * FROM users WHERE id = ?", [id]);
}

export async function findUserByEmail(email: string) {
  return queryOne<UserRow>("SELECT * FROM users WHERE LOWER(email) = ?", [normalizeEmail(email)]);
}

export async function findUserByUsername(username: string) {
  return queryOne<UserRow>("SELECT * FROM users WHERE username = ?", [username]);
}

export async function findUserByEmailOrUsername(email: string, username: string) {
  return queryOne<UserRow>(
    "SELECT * FROM users WHERE LOWER(email) = ? OR username = ? LIMIT 1",
    [normalizeEmail(email), username],
  );
}

export async function changeUsername(id: string, username: string) {
  await execute("UPDATE users SET username = ?, username_changed_at = NOW() WHERE id = ?", [username, id]);
  return findUserById(id);
}

export async function createUser(data: {
  username: string;
  email: string;
  password: string;
  displayName: string;
  contactEmail: string;
  mustChangePassword?: boolean;
  createdByPartnerId?: string;
}) {
  const id = newId();
  const themeId = newId();
  const email = normalizeEmail(data.email);
  await execute(
    `INSERT INTO users (id, username, email, password, display_name, contact_email, verified, must_change_password, created_by_partner_id)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [
      id,
      data.username,
      email,
      data.password,
      data.displayName,
      normalizeEmail(data.contactEmail),
      data.mustChangePassword ? 1 : 0,
      data.createdByPartnerId ?? null,
    ],
  );
  await execute(
    `INSERT INTO themes (id, user_id) VALUES (?, ?)`,
    [themeId, id],
  );
  return (await findUserById(id))!;
}

export async function updateUser(id: string, fields: Partial<{
  display_name: string;
  bio: string | null;
  category: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_work_phone: string | null;
  contact_work_email: string | null;
  contact_company: string | null;
  contact_website: string | null;
  contact_tagline: string | null;
  contact_department: string | null;
  contact_industry: string | null;
  contact_address_line1: string | null;
  contact_address_line2: string | null;
  contact_city: string | null;
  contact_state: string | null;
  contact_postal_code: string | null;
  contact_country: string | null;
  contact_card_data: import("../lib/contact-card-data.js").ContactCardData | null;
  date_of_birth: Date | null;
  verified: boolean;
  avatar_url: string | null;
  showcase_qr_id: string | null;
  showcase_qr_caption: string | null;
  email: string;
  password: string;
  must_change_password: boolean;
  password_changed_at: Date | null;
}>) {
  const sets: string[] = [];
  const params: SqlParams = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      let v: SqlParams[number];
      if (key === "verified") v = value ? 1 : 0;
      else if (key === "must_change_password") v = value ? 1 : 0;
      else if (key === "email" || key === "contact_email" || key === "contact_work_email") {
        v = typeof value === "string" ? normalizeEmail(value) : (value as SqlParams[number]);
      }
      else if (key === "contact_card_data") v = value ? JSON.stringify(value) : null;
      else v = value as SqlParams[number];
      params.push(v);
    }
  }
  if (sets.length === 0) return findUserById(id);
  params.push(id);
  await execute(`UPDATE users SET ${sets.join(", ")} WHERE id = ?`, params);
  return findUserById(id);
}

export async function deleteUser(id: string) {
  await execute("DELETE FROM users WHERE id = ?", [id]);
}

export async function setUserRole(id: string, role: string) {
  await execute("UPDATE users SET role = ? WHERE id = ?", [role, id]);
}

export async function listVerifiedUsers(limit = 12) {
  return query<Pick<UserRow, "username" | "display_name" | "avatar_url" | "bio" | "category">>(
    `SELECT username, display_name, avatar_url, bio, category FROM users WHERE verified = 1 LIMIT ?`,
    [limit],
  );
}

export async function listPublicUsernames() {
  return query<Pick<UserRow, "username">>(
    `SELECT username FROM users WHERE role != 'super_admin' ORDER BY username ASC`,
  );
}

export async function findUsersByPhoneDigits(digits: string) {
  const like = `%${digits.slice(-10)}%`;
  return query<UserRow>(
    `SELECT * FROM users WHERE REPLACE(REPLACE(REPLACE(contact_phone, ' ', ''), '-', ''), '+', '') LIKE ?
     OR REPLACE(REPLACE(REPLACE(contact_work_phone, ' ', ''), '-', ''), '+', '') LIKE ? LIMIT 5`,
    [like, like],
  );
}

export async function findUsersByNameAndCompany(displayName: string, company: string) {
  return query<UserRow>(
    `SELECT * FROM users WHERE LOWER(display_name) = LOWER(?) AND LOWER(contact_company) = LOWER(?) LIMIT 5`,
    [displayName, company],
  );
}
