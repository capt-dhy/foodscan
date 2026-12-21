import { getRecipeProvider } from "./providers/index.js";

export async function searchRecipes(normalizedName, cuisine) {
  if (!normalizedName || typeof normalizedName !== "string") {
    const error = new Error("A recipe search name is required.");
    error.statusCode = 400;
    throw error;
  }

  const provider = getRecipeProvider();
  return provider.searchRecipes(normalizedName.trim(), cuisine);
}

export async function getRecipe(id) {
  if (!id || typeof id !== "string") {
    const error = new Error("A recipe identifier is required.");
    error.statusCode = 400;
    throw error;
  }

  const provider = getRecipeProvider();
  return provider.getRecipe(id);
}
