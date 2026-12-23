import * as savedRecipeService from "./savedRecipe.service.js";
import { saveRecipeSchema } from "./savedRecipe.validator.js";

export async function saveRecipe(req, res, next) {
  try {
    const data = saveRecipeSchema.parse(req.body);
    const savedRecipe = await savedRecipeService.saveRecipe(req.user.id, data);
    res.status(201).json({ success: true, message: "Recipe saved.", data: savedRecipe });
  } catch (error) {
    next(error);
  }
}

export async function getSavedRecipes(req, res, next) {
  try {
    const recipes = await savedRecipeService.getSavedRecipes(req.user.id);
    res.status(200).json({ success: true, count: recipes.length, data: recipes });
  } catch (error) {
    next(error);
  }
}

export async function removeSavedRecipe(req, res, next) {
  try {
    const recipeId = decodeURIComponent(req.params.recipeId);
    await savedRecipeService.removeSavedRecipe(req.user.id, recipeId);
    res.status(200).json({ success: true, message: "Recipe removed from saved items." });
  } catch (error) {
    next(error);
  }
}
