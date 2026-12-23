import { body, param, query } from "express-validator";
import validateRequest from "./validateRequest.js";

const CONTACT_CATEGORIES = [
  "general",
  "technical_support",
  "account",
  "partnership",
  "complaint",
  "other",
];

export const contactSubmissionValidator = [
  body("userId").not().exists().withMessage("User ID is assigned by the server"),
  body("tenantId").not().exists().withMessage("Tenant ID is assigned by the server"),
  body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Name is required and must be at most 100 characters"),
  body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("phone").optional({ checkFalsy: true }).trim().isLength({ max: 32 }).withMessage("Phone must be at most 32 characters"),
  body("subject").trim().isLength({ min: 1, max: 180 }).withMessage("Subject is required and must be at most 180 characters"),
  body("category").optional().trim().isIn(CONTACT_CATEGORIES).withMessage("Invalid contact category"),
  body("message").trim().isLength({ min: 1, max: 5000 }).withMessage("Message is required and must be at most 5000 characters"),
  body("scope").optional().trim().isIn(["platform", "tenant"]).withMessage("Scope must be platform or tenant"),
  body("clinicId").optional({ checkFalsy: true }).isMongoId().withMessage("Invalid clinic ID"),
  validateRequest,
];

export const contactMessageListValidator = [
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
  query("search").optional().trim().isLength({ max: 100 }),
  query("status").optional().isIn(["new", "read", "replied", "closed"]),
  query("category").optional().isIn(CONTACT_CATEGORIES),
  query("tenantId").optional().custom((value) => value === "platform" || /^[a-f\d]{24}$/i.test(value)),
  validateRequest,
];

export const contactMessageIdValidator = [
  param("messageId").isMongoId().withMessage("Invalid message ID"),
  validateRequest,
];

export const contactMessageStatusValidator = [
  ...contactMessageIdValidator.slice(0, -1),
  body("status").isIn(["new", "read", "closed"]).withMessage("Invalid message status"),
  validateRequest,
];

export const contactMessageReplyValidator = [
  ...contactMessageIdValidator.slice(0, -1),
  body("message").trim().isLength({ min: 1, max: 5000 }).withMessage("Reply is required and must be at most 5000 characters"),
  validateRequest,
];
