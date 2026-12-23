import mongoose from "mongoose";
import SavedRecipe from "./savedRecipe.model.js";

export async function saveRecipe(userId, data) {
  return SavedRecipe.findOneAndUpdate(
    { user: userId, recipeId: data.recipeId },
    { $setOnInsert: { user: userId, ...data } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

export function getSavedRecipes(userId) {
  return SavedRecipe.find({ user: userId }).sort({ createdAt: -1 });
}

export async function removeSavedRecipe(userId, recipeId) {
  let saved = await SavedRecipe.findOneAndDelete({ user: userId, recipeId });
  if (!saved && mongoose.isValidObjectId(recipeId)) {
    saved = await SavedRecipe.findOneAndDelete({ _id: recipeId, user: userId });
  }
  if (!saved) {
    const error = new Error("Saved recipe not found.");
    error.statusCode = 404;
    throw error;
  }
  return saved;
}
