import { Router } from "express";
import { protect } from "../../middleware/auth.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";
import {
  discoverRecipes,
  searchRecipes,
  getFeaturedRecipe,
  getRecipe,
  getRecipeFeed
} from "./recipes.controller.js";

const router = Router();
router.use(protect);
router.post("/discover", uploadImage, discoverRecipes);
router.get("/featured", getFeaturedRecipe);
router.get("/feed", getRecipeFeed);
router.get("/search", searchRecipes);
router.get("/:id", getRecipe);

export default router;
