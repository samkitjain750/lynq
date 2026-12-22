import type { UserRow } from "../db/types.js";
import { isFeatureEnabled } from "./features.js";

const ADMIN_ROLES = new Set(["admin", "super_admin"]);

function allowedOperatorIds(): Set<string> {
  const raw = process.env.CARD_SCANNER_ALLOWED_USER_IDS ?? "";
  return new Set(raw.split(",").map((s) => s.trim()).filter(Boolean));
}

export function userHasCardScannerAccess(user: Pick<UserRow, "id" | "role">): boolean {
  if (!isFeatureEnabled("cardScanner")) return false;
  if (user.role && ADMIN_ROLES.has(user.role)) return true;
  const allowed = allowedOperatorIds();
  if (allowed.size === 0) return true;
  return allowed.has(user.id);
}
