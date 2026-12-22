import { Router } from "express";
import * as analytics from "../db/analytics.js";
import * as links from "../db/links.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { requirePasswordChanged } from "../middleware/requirePasswordChanged.js";
import { resolveManageContext } from "../middleware/partnerManage.js";
import { getTargetUserId, isManagingBusiness } from "../lib/target-user.js";

const router = Router();
router.use(requireAuth, resolveManageContext, requirePasswordChanged);

router.get("/", async (req: AuthRequest, res) => {
  const uid = getTargetUserId(req);
  const days = Number(req.query.days ?? 30);
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [views, clicks, contactSaves, linkRows] = await Promise.all([
    analytics.getProfileViewsSince(uid, since),
    analytics.getLinkClicksSince(uid, since),
    analytics.getContactSavesSince(uid, since),
    links.listLinksForAnalytics(uid),
  ]);

  res.json({
    views: views.map((v) => ({ created_at: v.created_at, country: v.country, device: v.device })),
    clicks: clicks.map((c) => ({
      created_at: c.created_at,
      country: c.country,
      device: c.device,
      link_id: c.link_id,
    })),
    contact_saves: contactSaves.map((s) => ({
      created_at: s.created_at,
      country: s.country,
      device: s.device,
    })),
    links: linkRows.map((l) => ({ id: l.id, title: l.title, click_count: l.click_count })),
  });
});

export default router;
