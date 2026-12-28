import express from "express";
import multer from "multer";
import protectRoute from "../middleware/protectRoute.js";
import { requireTenantMembership } from "../middleware/requireTenantMembership.js";
import { analyzeBreed, handleBreedImageUpload } from "../controllers/breedAnalyzer.controller.js";

const router = express.Router();
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 3, parts: 4 },
}).single("image");

router.use(protectRoute, requireTenantMembership);
router.post("/analyze", handleBreedImageUpload(uploadImage), analyzeBreed);

export default router;
