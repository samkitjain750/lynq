import type { Response, NextFunction } from "express";
import * as users from "../db/users.js";
import type { AuthRequest } from "./auth.js";

export async function requirePasswordChanged(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.effectiveUserId) {
    next();
    return;
  }
  const user = await users.findUserById(req.userId!);
  if (!user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (user.must_change_password && user.role !== "super_admin") {
    res.status(403).json({
      error: "You must change your password before continuing",
      code: "MUST_CHANGE_PASSWORD",
    });
    return;
  }
  next();
}
