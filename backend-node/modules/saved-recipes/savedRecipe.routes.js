import { Router } from "express";
import { protect } from "../../middleware/auth.middleware.js";
import { getSavedRecipes, removeSavedRecipe, saveRecipe } from "./savedRecipe.controller.js";

const router = Router();
router.use(protect);
router.post("/", saveRecipe);
router.get("/", getSavedRecipes);
router.delete("/:recipeId", removeSavedRecipe);

export default router;
