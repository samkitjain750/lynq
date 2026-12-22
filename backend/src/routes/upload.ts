import { Router } from "express";
import path from "path";
import { upload } from "../lib/upload.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);

router.post("/", upload.single("file"), (req: AuthRequest, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  res.json({ url: `/uploads/${req.file.filename}` });
});

export default router;
