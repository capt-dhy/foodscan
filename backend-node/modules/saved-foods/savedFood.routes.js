
import { Router } from "express";

import {
  saveFood,
  getSavedFoods,
  getSavedFoodById,
  removeSavedFood
} from "./savedFood.controller.js";

import { protect } from "../../middleware/auth.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";

const router = Router();

router.use(protect);

// Save a food
router.post("/", uploadImage, saveFood);

// Get all saved foods
router.get("/", getSavedFoods);

// Get a specific saved food
router.get("/:id", getSavedFoodById);

// Remove a saved food
router.delete("/:id", removeSavedFood);

export default router;
