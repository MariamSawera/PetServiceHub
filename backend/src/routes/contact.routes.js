import express from "express";
import {
  contactSubmissionValidator,
} from "../middleware/contactValidators.js";
import optionalProtectRoute from "../middleware/optionalProtectRoute.js";
import { contactSubmissionRateLimiter } from "../middleware/rateLimiters.js";
import { createContactMessage } from "../controllers/contact.controller.js";

const router = express.Router();

router.post(
  "/",
  contactSubmissionRateLimiter,
  optionalProtectRoute,
  contactSubmissionValidator,
  createContactMessage
);

export default router;
