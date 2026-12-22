import { randomUUID } from "crypto";
import { query, queryOne } from "../../lib/db.js";

export type CommissionEntry = {
  id: string;
  partner_id: string;
  business_user_id: string;
  event_type: string;
  amount_cents: number;
  currency: string;
  status: string;
  reference_id: string | null;
  notes: string | null;
  created_at: Date;
  partner_username?: string;
  partner_display_name?: string | null;
  business_username?: string;
  business_display_name?: string | null;
};

export async function listCommissionsForPartner(
  partnerId: string,
  status?: string,
): Promise<CommissionEntry[]> {
  if (status) {
    return query<CommissionEntry>(
      "SELECT * FROM commission_ledger WHERE partner_id = ? AND status = ? ORDER BY created_at DESC",
      [partnerId, status],
    );
  }
  return query<CommissionEntry>(
    "SELECT * FROM commission_ledger WHERE partner_id = ? ORDER BY created_at DESC",
    [partnerId],
  );
}

export async function createCommissionEntry(input: {
  partnerId: string;
  businessUserId: string;
  eventType: string;
  amountCents: number;
  currency?: string;
  referenceId?: string;
  notes?: string;
}): Promise<string> {
  const id = randomUUID();
  await query(
    `INSERT INTO commission_ledger
     (id, partner_id, business_user_id, event_type, amount_cents, currency, reference_id, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.partnerId,
      input.businessUserId,
      input.eventType,
      input.amountCents,
      input.currency ?? "INR",
      input.referenceId ?? null,
      input.notes ?? null,
    ],
  );
  return id;
}

export async function getCommissionSummary(partnerId: string) {
  const row = await queryOne<{
    total_cents: number;
    pending_cents: number;
    paid_cents: number;
    entry_count: number;
  }>(
    `SELECT
       COALESCE(SUM(amount_cents), 0) AS total_cents,
       COALESCE(SUM(CASE WHEN status = 'pending' THEN amount_cents ELSE 0 END), 0) AS pending_cents,
       COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_cents ELSE 0 END), 0) AS paid_cents,
       COUNT(*) AS entry_count
     FROM commission_ledger WHERE partner_id = ?`,
    [partnerId],
  );
  return row ?? { total_cents: 0, pending_cents: 0, paid_cents: 0, entry_count: 0 };
}

export async function hasPaidPlanCommission(businessUserId: string): Promise<boolean> {
  const row = await queryOne<{ c: number }>(
    "SELECT COUNT(*) AS c FROM commission_ledger WHERE business_user_id = ? AND event_type = 'paid_plan_activation'",
    [businessUserId],
  );
  return (row?.c ?? 0) > 0;
}

export async function listAllCommissions(status?: string): Promise<CommissionEntry[]> {
  const baseSql = `
    SELECT cl.*,
           pu.username AS partner_username,
           pu.display_name AS partner_display_name,
           bu.username AS business_username,
           bu.display_name AS business_display_name
    FROM commission_ledger cl
    JOIN campus_partners cp ON cp.id = cl.partner_id
    JOIN users pu ON pu.id = cp.user_id
    JOIN users bu ON bu.id = cl.business_user_id
  `;
  if (status) {
    return query<CommissionEntry>(
      `${baseSql} WHERE cl.status = ? ORDER BY cl.created_at DESC`,
      [status],
    );
  }
  return query<CommissionEntry>(`${baseSql} ORDER BY cl.created_at DESC`);
}

export async function updateCommissionStatus(id: string, status: string): Promise<boolean> {
  const row = await queryOne<{ id: string }>("SELECT id FROM commission_ledger WHERE id = ?", [id]);
  if (!row) return false;
  await query("UPDATE commission_ledger SET status = ? WHERE id = ?", [status, id]);
  return true;
}
