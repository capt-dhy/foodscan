import { recognizeDish } from "../../services/ai/foodRecognition.service.js";
import * as recipeSearch from "../../services/recipes/recipeSearch.service.js";

const MINIMUM_RECIPE_DISCOVERY_CONFIDENCE = 0.6;

export function shouldSearchForRecipes(identification) {
  return Boolean(
    identification &&
    identification.normalizedName &&
    identification.normalizedName !== "unclear" &&
    identification.dishName !== "Unclear" &&
    typeof identification.confidence === "number" &&
    identification.confidence >= MINIMUM_RECIPE_DISCOVERY_CONFIDENCE
  );
}

export async function discoverRecipes(file) {
  if (!file) {
    const error = new Error("Food image is required.");
    error.statusCode = 400;
    throw error;
  }

  const identification = await recognizeDish(file);
  let recipes = [];

  if (shouldSearchForRecipes(identification)) {
    recipes = await recipeSearch.searchRecipes(
      identification.normalizedName,
      identification.cuisine
    );
  }

  return {
    identification,
    recipes,
    total: recipes.length
  };
}

export async function searchRecipes(query, cuisine) {
  const recipes = await recipeSearch.searchRecipes(query, cuisine);
  return { recipes, total: recipes.length };
}

export async function getFeaturedRecipe() {
  return recipeSearch.getFeaturedRecipe();
}

export async function getRecipe(id) {
  return recipeSearch.getRecipe(id);
}

export async function getRecipeFeed({ cuisines = [], limit = 12 } = {}) {
  return recipeSearch.getRecipeFeed({ cuisines, limit });
}
