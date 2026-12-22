import { randomUUID } from "crypto";
import { query, queryOne } from "../../lib/db.js";

export type CrmLead = {
  id: string;
  business_user_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  status: string;
  source: string;
  created_at: Date;
  updated_at: Date;
};

export async function listLeads(businessUserId: string, status?: string): Promise<CrmLead[]> {
  if (status) {
    return query<CrmLead>(
      "SELECT * FROM crm_leads WHERE business_user_id = ? AND status = ? ORDER BY created_at DESC",
      [businessUserId, status],
    );
  }
  return query<CrmLead>(
    "SELECT * FROM crm_leads WHERE business_user_id = ? ORDER BY created_at DESC",
    [businessUserId],
  );
}

export async function createLead(input: {
  businessUserId: string;
  name: string;
  phone?: string;
  email?: string;
  message?: string;
  source?: string;
}): Promise<string> {
  const id = randomUUID();
  await query(
    `INSERT INTO crm_leads (id, business_user_id, name, phone, email, message, source)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.businessUserId,
      input.name,
      input.phone ?? null,
      input.email ?? null,
      input.message ?? null,
      input.source ?? "profile_form",
    ],
  );
  return id;
}

export async function updateLeadStatus(
  leadId: string,
  businessUserId: string,
  status: string,
): Promise<boolean> {
  const row = await queryOne<{ id: string }>(
    "SELECT id FROM crm_leads WHERE id = ? AND business_user_id = ?",
    [leadId, businessUserId],
  );
  if (!row) return false;
  await query("UPDATE crm_leads SET status = ? WHERE id = ?", [status, leadId]);
  return true;
}
