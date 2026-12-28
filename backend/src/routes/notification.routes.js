import express from "express";
import protectRoute from "../middleware/protectRoute.js";
import { requireTenantMembership } from "../middleware/requireTenantMembership.js";
import { listNotifications, markAllNotificationsRead, markNotificationRead, registerPushToken, removePushToken } from "../controllers/notification.controller.js";

const router = express.Router();

router.use(protectRoute, requireTenantMembership);
router.get("/", listNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.post("/push-token", registerPushToken);
router.delete("/push-token", removePushToken);
router.patch("/:notificationId/read", markNotificationRead);

export default router;
