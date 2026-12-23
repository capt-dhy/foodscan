import { recognizeDish } from "../../services/ai/foodRecognition.service.js";
import * as recipeSearch from "../../services/recipes/recipeSearch.service.js";
import { buildSearchIntent } from "../../services/recipes/intent.service.js";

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
    const intent = buildSearchIntent({
      query: identification.normalizedName,
      cuisine: identification.cuisine || "",
      searchType: "discover",
    });
    recipes = await recipeSearch.searchRecipes(
      intent.query,
      intent.cuisine,
      { country: intent.country, intent }
    );
  }

  return {
    identification,
    recipes,
    total: recipes.length
  };
}

export async function searchRecipes(query, cuisine, options = {}) {
  const recipes = await recipeSearch.searchRecipes(query, cuisine, options);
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

export function getProviders() {
  return recipeSearch.getProvidersInfo();
}
