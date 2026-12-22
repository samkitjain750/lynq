import type { AuthRequest } from "../middleware/auth.js";

/** User whose data is being read/written (business when partner is managing). */
export function getTargetUserId(req: AuthRequest): string {
  return req.effectiveUserId ?? req.userId!;
}

export function isManagingBusiness(req: AuthRequest): boolean {
  return Boolean(req.effectiveUserId);
}
