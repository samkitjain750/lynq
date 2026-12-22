import { randomUUID } from "crypto";
import { query, queryOne, type SqlParams } from "../../lib/db.js";

export type QrAsset = {
  id: string;
  user_id: string;
  qr_type: string;
  label: string | null;
  target_path: string;
  design_json: string | null;
  scan_count: number;
  created_at: Date;
};

export async function listQrAssets(userId: string, qrType?: string): Promise<QrAsset[]> {
  if (qrType) {
    return query<QrAsset>(
      "SELECT * FROM qr_assets WHERE user_id = ? AND qr_type = ? ORDER BY created_at DESC",
      [userId, qrType],
    );
  }
  return query<QrAsset>(
    "SELECT * FROM qr_assets WHERE user_id = ? ORDER BY created_at DESC",
    [userId],
  );
}

export async function createQrAsset(input: {
  userId: string;
  qrType: string;
  label?: string;
  targetPath: string;
  designJson?: string | null;
}): Promise<string> {
  const id = randomUUID();
  await query(
    `INSERT INTO qr_assets (id, user_id, qr_type, label, target_path, design_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.userId,
      input.qrType,
      input.label ?? null,
      input.targetPath,
      input.designJson ?? null,
    ],
  );
  return id;
}

export async function incrementQrScan(qrId: string): Promise<void> {
  await query("UPDATE qr_assets SET scan_count = scan_count + 1 WHERE id = ?", [qrId]);
}

export async function getQrAsset(qrId: string): Promise<QrAsset | null> {
  return queryOne<QrAsset>("SELECT * FROM qr_assets WHERE id = ?", [qrId]);
}

export async function updateQrAsset(
  qrId: string,
  userId: string,
  fields: Partial<{
    label: string | null;
    target_path: string;
    qr_type: string;
  }>,
): Promise<QrAsset | null> {
  const row = await getQrAsset(qrId);
  if (!row || row.user_id !== userId) return null;

  const sets: string[] = [];
  const params: SqlParams = [];
  if (fields.label !== undefined) {
    sets.push("label = ?");
    params.push(fields.label);
  }
  if (fields.target_path !== undefined) {
    sets.push("target_path = ?");
    params.push(fields.target_path);
  }
  if (fields.qr_type !== undefined) {
    sets.push("qr_type = ?");
    params.push(fields.qr_type);
  }
  if (sets.length === 0) return row;
  params.push(qrId, userId);
  await query(`UPDATE qr_assets SET ${sets.join(", ")} WHERE id = ? AND user_id = ?`, params);
  return getQrAsset(qrId);
}

export async function deleteQrAsset(qrId: string, userId: string): Promise<boolean> {
  const row = await getQrAsset(qrId);
  if (!row || row.user_id !== userId) return false;
  await query("DELETE FROM qr_assets WHERE id = ?", [qrId]);
  return true;
}
