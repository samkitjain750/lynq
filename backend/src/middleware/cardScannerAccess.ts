import type { Response, NextFunction } from "express";
import { findUserById } from "../db/users.js";
import { userHasCardScannerAccess } from "../lib/card-scanner-access.js";
import { isFeatureEnabled } from "../lib/features.js";
import type { AuthRequest } from "./auth.js";

export function requireCardScannerAccess() {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!isFeatureEnabled("cardScanner")) {
      res.status(404).json({ error: "Feature not enabled" });
      return;
    }
    if (!req.userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await findUserById(req.userId);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (!userHasCardScannerAccess(user)) {
      res.status(403).json({ error: "Card Scanner access not authorized for this account" });
      return;
    }
    next();
  };
}
