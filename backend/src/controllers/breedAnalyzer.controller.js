import mongoose from "mongoose";
import Pet from "../models/Pet.js";
import { analyzeBreedImage, BreedAnalyzerNotConfiguredError } from "../services/breedAnalyzer.service.js";
import { detectImageMimeType } from "../utils/imageMimeType.js";

const supportedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const supportedLifeStages = new Set(["puppy_kitten", "adult", "senior"]);

const normalizeLifeStage = (value) => typeof value === "string"
  ? value.trim().toLowerCase().replace(/[ /-]+/g, "_")
  : "";

export const analyzeBreed = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "An image file is required in the 'image' field" });

  const detectedMimeType = detectImageMimeType(req.file.buffer);
  if (!supportedImageTypes.has(req.file.mimetype) || detectedMimeType !== req.file.mimetype) {
    return res.status(415).json({ message: "Use a valid JPEG, PNG, or WEBP image" });
  }

  if (req.body?.species !== undefined && typeof req.body.species !== "string") {
    return res.status(400).json({ message: "Species must be dog or cat" });
  }
  const species = req.body?.species?.trim().toLowerCase() || "";
  if (species && !["dog", "cat"].includes(species)) {
    return res.status(400).json({ message: "Species must be dog or cat" });
  }

  if (req.body?.lifeStage !== undefined && typeof req.body.lifeStage !== "string") {
    return res.status(400).json({ message: "Life stage must be puppy_kitten, adult, or senior" });
  }
  const lifeStage = normalizeLifeStage(req.body?.lifeStage);
  if (lifeStage && !supportedLifeStages.has(lifeStage)) {
    return res.status(400).json({ message: "Life stage must be puppy_kitten, adult, or senior" });
  }

  if (req.body?.petId !== undefined && typeof req.body.petId !== "string") {
    return res.status(400).json({ message: "Pet ID is invalid" });
  }
  const petId = req.body?.petId?.trim() || "";
  if (petId && !mongoose.isValidObjectId(petId)) {
    return res.status(400).json({ message: "Pet ID is invalid" });
  }

  try {
    if (petId) {
      const pet = await Pet.findOne({ _id: petId, owner: req.user._id, tenantId: req.tenantId }).select("_id");
      if (!pet) return res.status(404).json({ message: "Pet not found" });
    }

    const result = await analyzeBreedImage({
      imageBuffer: req.file.buffer,
      imageMimeType: detectedMimeType,
      species: species || undefined,
      lifeStage: lifeStage || undefined,
      petId: petId || undefined,
      ownerId: req.user._id,
      tenantId: req.tenantId,
    });
    return res.json(result);
  } catch (error) {
    if (error instanceof BreedAnalyzerNotConfiguredError) {
      return res.status(503).json({ code: error.code, message: error.message });
    }
    console.error("analyzeBreed error", error);
    return res.status(500).json({ message: "Could not analyze the pet image" });
  }
};

export const handleBreedImageUpload = (upload) => (req, res, next) => {
  upload(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ message: "Image must be 8 MB or smaller" });
    }
    if (error.name === "MulterError") {
      return res.status(400).json({ message: "Invalid image upload request" });
    }
    console.error("breed image upload error", error);
    return res.status(400).json({ message: "Could not read uploaded image" });
  });
};
