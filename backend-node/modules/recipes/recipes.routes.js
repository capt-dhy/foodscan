import { Router } from "express";
import { protect } from "../../middleware/auth.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";
import {
  discoverRecipes,
  searchRecipes,
  getRecipe
} from "./recipes.controller.js";

const router = Router();

router.use(protect);

router.post("/discover", uploadImage, discoverRecipes);
router.get("/search", searchRecipes);
router.get("/:id", getRecipe);

export default router;
