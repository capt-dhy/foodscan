import { getRecipeProvider } from "./providers/index.js";

export async function searchRecipes(normalizedName, cuisine) {
  const query = typeof normalizedName === "string" ? normalizedName.trim() : "";
  if (!query && !cuisine) {
    const error = new Error("A recipe search name or cuisine is required.");
    error.statusCode = 400;
    throw error;
  }

  const provider = getRecipeProvider();
  return provider.searchRecipes(query, cuisine);
}

export async function getFeaturedRecipe() {
  const provider = getRecipeProvider();
  return provider.getRandomRecipe();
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

export async function getRecipeFeed(options) {
  const provider = getRecipeProvider();
  return provider.getRecipeFeed(options);
}
