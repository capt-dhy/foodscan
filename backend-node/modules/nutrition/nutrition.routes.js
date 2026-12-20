
import { Router } from "express";

import {
  calculateNutrition,
  getNutritionInfo
} from "./nutrition.controller.js";

import { protect } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(protect);

// Calculate nutrition for food
router.post("/calculate", calculateNutrition);

// Get nutrition information
router.get("/:foodId", getNutritionInfo);

export default router;
