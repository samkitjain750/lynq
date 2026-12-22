import type { Response, NextFunction } from "express";
import type { AuthRequest } from "./auth.js";
import * as users from "../db/users.js";

export async function requireSuperAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const user = await users.findUserById(userId);
  if (!user || user.role !== "super_admin") {
    res.status(403).json({ error: "Super admin only" });
    return;
  }
  next();
}
