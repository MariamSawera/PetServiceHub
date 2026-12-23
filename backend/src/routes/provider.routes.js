import express from "express";
import Clinic from "../models/Clinic.js";
import {
  contactMessageIdValidator,
  contactMessageListValidator,
  contactMessageReplyValidator,
  contactMessageStatusValidator,
} from "../middleware/contactValidators.js";
import protectRoute from "../middleware/protectRoute.js";
import { requireTenantRole } from "../middleware/requireTenantRole.js";
import {
  getContactMessage,
  listContactMessages,
  replyToContactMessage,
  updateContactMessageStatus,
} from "../controllers/contact.controller.js";

const router = express.Router();

const attachOwnedClinicIds = async (req, res, next) => {
  try {
    const clinics = await Clinic.find({
      tenantId: req.tenantId,
      owner: req.user._id,
    }).select("_id");
    req.providerClinicIds = clinics.map((clinic) => clinic._id);
    return next();
  } catch (error) {
    console.error("attachOwnedClinicIds error", error);
    return res.status(500).json({ message: "Could not load provider clinic access" });
  }
};

router.use(protectRoute, requireTenantRole("provider"), attachOwnedClinicIds);

router.get("/messages", contactMessageListValidator, listContactMessages);
router.get("/messages/:messageId", contactMessageIdValidator, getContactMessage);
router.patch("/messages/:messageId/status", contactMessageStatusValidator, updateContactMessageStatus);
router.post("/messages/:messageId/reply", contactMessageReplyValidator, replyToContactMessage);

export default router;
