import { randomUUID } from "crypto";
import { query, queryOne } from "../../lib/db.js";

export type CampusPartner = {
  id: string;
  user_id: string;
  referral_code: string;
  display_name: string | null;
  active: number;
  created_at: Date;
};

export async function getPartnerById(partnerId: string): Promise<CampusPartner | null> {
  return queryOne<CampusPartner>("SELECT * FROM campus_partners WHERE id = ?", [partnerId]);
}

export async function isReferralCodeTaken(code: string, excludePartnerId?: string): Promise<boolean> {
  const row = await queryOne<{ id: string }>(
    `SELECT id FROM campus_partners WHERE referral_code = ?${excludePartnerId ? " AND id != ?" : ""} LIMIT 1`,
    excludePartnerId ? [code, excludePartnerId] : [code],
  );
  return Boolean(row);
}

export async function getPartnerByUserId(userId: string): Promise<CampusPartner | null> {
  return queryOne<CampusPartner>("SELECT * FROM campus_partners WHERE user_id = ?", [userId]);
}

export async function getPartnerByCode(code: string): Promise<CampusPartner | null> {
  return queryOne<CampusPartner>(
    "SELECT * FROM campus_partners WHERE referral_code = ? AND active = 1",
    [code],
  );
}

export async function listPartnerBusinesses(partnerId: string) {
  return query<{
    id: string;
    business_user_id: string;
    referral_code_used: string | null;
    created_at: Date;
    username: string;
    display_name: string | null;
    email: string;
  }>(
    `SELECT pb.id, pb.business_user_id, pb.referral_code_used, pb.created_at,
            u.username, u.display_name, u.email
     FROM partner_businesses pb
     JOIN users u ON u.id = pb.business_user_id
     WHERE pb.partner_id = ?
     ORDER BY pb.created_at DESC`,
    [partnerId],
  );
}

export async function attachBusinessToPartner(
  partnerId: string,
  businessUserId: string,
  codeUsed: string | null,
): Promise<string> {
  const id = randomUUID();
  await query(
    `INSERT INTO partner_businesses (id, partner_id, business_user_id, referral_code_used)
     VALUES (?, ?, ?, ?)`,
    [id, partnerId, businessUserId, codeUsed],
  );
  return id;
}

function slugifyCode(input: string): string {
  const base = input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) || "PARTNER";
  const suffix = randomUUID().replace(/-/g, "").slice(0, 4).toUpperCase();
  return `${base}-${suffix}`;
}

export async function createPartner(
  userId: string,
  displayName: string | null,
  referralCode?: string | null,
): Promise<CampusPartner> {
  let code = referralCode?.toUpperCase().trim() || slugifyCode(displayName ?? userId);
  for (let i = 0; i < 8; i++) {
    const taken = await isReferralCodeTaken(code);
    if (!taken) break;
    code = slugifyCode(`${displayName ?? userId}${i}`);
  }
  const id = randomUUID();
  await query(
    `INSERT INTO campus_partners (id, user_id, referral_code, display_name)
     VALUES (?, ?, ?, ?)`,
    [id, userId, code, displayName],
  );
  return (await getPartnerByUserId(userId))!;
}

export async function updatePartner(
  partnerId: string,
  fields: Partial<{ display_name: string | null; active: boolean; referral_code: string }>,
) {
  const sets: string[] = [];
  const params: Array<string | number | null> = [];
  if (fields.display_name !== undefined) {
    sets.push("display_name = ?");
    params.push(fields.display_name);
  }
  if (fields.active !== undefined) {
    sets.push("active = ?");
    params.push(fields.active ? 1 : 0);
  }
  if (fields.referral_code !== undefined) {
    sets.push("referral_code = ?");
    params.push(fields.referral_code.toUpperCase());
  }
  if (sets.length === 0) return getPartnerById(partnerId);
  params.push(partnerId);
  await query(`UPDATE campus_partners SET ${sets.join(", ")} WHERE id = ?`, params);
  return getPartnerById(partnerId);
}

export async function countPartnerBusinesses(partnerId: string): Promise<number> {
  const row = await queryOne<{ c: number }>(
    "SELECT COUNT(*) AS c FROM partner_businesses WHERE partner_id = ?",
    [partnerId],
  );
  return row?.c ?? 0;
}

export async function partnerCanManageBusiness(partnerUserId: string, businessUserId: string): Promise<boolean> {
  const partner = await getPartnerByUserId(partnerUserId);
  if (!partner || !partner.active) return false;
  const row = await queryOne<{ id: string }>(
    `SELECT pb.id FROM partner_businesses pb WHERE pb.partner_id = ? AND pb.business_user_id = ? LIMIT 1`,
    [partner.id, businessUserId],
  );
  return Boolean(row);
}

export async function getPartnerForBusinessUser(businessUserId: string): Promise<CampusPartner | null> {
  return queryOne<CampusPartner>(
    `SELECT cp.*
     FROM partner_businesses pb
     JOIN campus_partners cp ON cp.id = pb.partner_id
     WHERE pb.business_user_id = ?
     LIMIT 1`,
    [businessUserId],
  );
}
