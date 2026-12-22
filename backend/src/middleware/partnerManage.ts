import type { Response, NextFunction } from "express";
import * as referrals from "../db/platform/referrals.js";
import type { AuthRequest } from "./auth.js";

const HEADER = "x-manage-business-user-id";

/** Lets campus partners act on linked business accounts via request header. */
export async function resolveManageContext(req: AuthRequest, res: Response, next: NextFunction) {
  const manageId = req.header(HEADER);
  if (!manageId) {
    next();
    return;
  }
  if (!req.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const allowed = await referrals.partnerCanManageBusiness(req.userId, manageId);
  if (!allowed) {
    res.status(403).json({ error: "You cannot manage this business" });
    return;
  }
  req.effectiveUserId = manageId;
  next();
}
