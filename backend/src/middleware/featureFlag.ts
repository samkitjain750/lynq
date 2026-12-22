import type { Response, NextFunction } from "express";
import { isFeatureEnabled, type FeatureFlag } from "../lib/features.js";

export function requireFeature(flag: FeatureFlag) {
  return (_req: unknown, res: Response, next: NextFunction) => {
    if (!isFeatureEnabled(flag)) {
      res.status(404).json({ error: "Feature not enabled" });
      return;
    }
    next();
  };
}
