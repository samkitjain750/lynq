import * as users from "../../db/users.js";
import * as referrals from "../../db/platform/referrals.js";
import type { CampusPartner } from "../../db/platform/referrals.js";
import { isFeatureEnabled } from "../../lib/features.js";

/** Ensure the card-scanner operator has an active campus partner profile. */
export async function ensurePartnerForCardScannerOperator(
  operatorUserId: string,
): Promise<CampusPartner | null> {
  if (!isFeatureEnabled("partnerPortal")) return null;

  let partner = await referrals.getPartnerByUserId(operatorUserId);
  if (partner && !partner.active) {
    await referrals.updatePartner(partner.id, { active: true });
    partner = await referrals.getPartnerByUserId(operatorUserId);
  }
  if (partner) return partner;

  const user = await users.findUserById(operatorUserId);
  if (!user) return null;

  partner = await referrals.createPartner(
    operatorUserId,
    user.display_name ?? user.username ?? null,
  );

  const role = user.role ?? "owner";
  if (!["admin", "super_admin", "partner"].includes(role)) {
    await users.setUserRole(operatorUserId, "partner");
  }

  return partner;
}

/** Link every card-scanner profile created by this operator to their partner account. */
export async function syncCardScannerProfilesToPartner(operatorUserId: string): Promise<number> {
  const partner = await ensurePartnerForCardScannerOperator(operatorUserId);
  if (!partner) return 0;

  const cardDb = await import("../../db/card-scanner/index.js");
  const rows = await cardDb.listGeneratedUserIdsForOperator(operatorUserId);
  let linked = 0;

  for (const row of rows) {
    const businessUserId = row.generated_user_id;
    if (!businessUserId) continue;

    const existingPartner = await referrals.getPartnerForBusinessUser(businessUserId);
    if (existingPartner) continue;

    await referrals.attachBusinessToPartner(partner.id, businessUserId, partner.referral_code);
    linked++;
  }

  return linked;
}

/** Link a card-scanner business to the operator's partner account when missing. */
export async function ensurePartnerLinkForScannedCard(
  operatorUserId: string,
  businessUserId: string,
): Promise<boolean> {
  const operatorPartner = await ensurePartnerForCardScannerOperator(operatorUserId);
  if (!operatorPartner) return false;

  const existingPartner = await referrals.getPartnerForBusinessUser(businessUserId);
  if (existingPartner) {
    return existingPartner.id === operatorPartner.id;
  }

  await referrals.attachBusinessToPartner(
    operatorPartner.id,
    businessUserId,
    operatorPartner.referral_code,
  );
  return true;
}
