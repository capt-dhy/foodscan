
import { Router } from "express";

import {
  recognizeFood,
  recognizeMeal
} from "./recognition.controller.js";

import { protect } from "../../middleware/auth.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";

const router = Router();

router.use(protect);

// Recognize an individual food
router.post("/food", uploadImage, recognizeFood);

// Recognize a complete meal
router.post("/meal", uploadImage, recognizeMeal);

export default router;
