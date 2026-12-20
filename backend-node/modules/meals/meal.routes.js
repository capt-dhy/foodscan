
import { Router } from "express";

import {
  createMeal,
  getUserMeals,
  getMealById,
  updateMeal,
  deleteMeal
} from "./meal.controller.js";

import { protect } from "../../middleware/auth.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";

const router = Router();

// All meal routes require authentication
router.use(protect);

// Create a meal
router.post("/", uploadImage, createMeal);

// Get all user's meals
router.get("/", getUserMeals);

// Get a specific meal
router.get("/:id", getMealById);

// Update a meal
router.patch("/:id", uploadImage, updateMeal);

// Delete a meal
router.delete("/:id", deleteMeal);

export default router;
