import axios from "axios";
import { env } from "../../../config/env.js";

const REQUEST_TIMEOUT_MS = 12_000;

const CUISINE_ALIASES = {
  "west african": ["nigerian", "ghanaian", "senegalese", "ivorian", "sierra leonean", "liberian", "gambian", "togolese", "beninese", "burkinabe", "malian", "nigerien", "guinean"],
  "east african": ["kenyan", "ethiopian", "tanzanian", "ugandan", "rwandan", "burundian", "somali", "eritrean"],
  "north african": ["moroccan", "egyptian", "tunisian", "algerian", "libyan", "sudanese"],
  "southern african": ["south african", "zimbabwean", "zambian", "botswanan", "namibian", "mozambican", "malawian", "lesotho", "swazi"],
  "central african": ["cameroonian", "congolese", "gabonese", "chadian", "central african"]
};

export function matchesCuisine(recipeCuisine, requestedCuisine) {
  if (!requestedCuisine) return true;
  if (typeof recipeCuisine !== "string" || !recipeCuisine.trim()) return true;

  const recipeArea = recipeCuisine.trim().toLowerCase();
  const requestedArea = requestedCuisine.trim().toLowerCase();
  if (!requestedArea) return true;
  if (recipeArea.includes(requestedArea) || requestedArea.includes(recipeArea)) {
    return true;
  }

  const aliases = CUISINE_ALIASES[requestedArea];
  return aliases ? aliases.some((alias) => recipeArea.includes(alias)) : false;
}

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeHttpUrl(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim())) {
    return null;
  }
  return value.trim();
}

function createClient() {
  const key = env.theMealDbApiKey;
  if (!key) {
    throw createError(
      "Recipe search is not configured. Set THEMEALDB_API_KEY.",
      500
    );
  }

  return axios.create({
    baseURL: `https://www.themealdb.com/api/json/v1/${encodeURIComponent(key)}`,
    timeout: REQUEST_TIMEOUT_MS
  });
}

function normalizeIngredient(meal, index) {
  const ingredient = meal[`strIngredient${index}`];
  const measure = meal[`strMeasure${index}`];
  if (typeof ingredient !== "string" || !ingredient.trim()) {
    return null;
  }

  return {
    name: ingredient.trim(),
    quantity: typeof measure === "string" && measure.trim()
      ? measure.trim()
      : null
  };
}

export function normalizeMeal(meal) {
  if (!meal || typeof meal !== "object") {
    return null;
  }

  const ingredients = [];
  for (let index = 1; index <= 20; index += 1) {
    const ingredient = normalizeIngredient(meal, index);
    if (ingredient) {
      ingredients.push(ingredient);
    }
  }

  const instructions = typeof meal.strInstructions === "string"
    ? meal.strInstructions
        .split(/\r?\n+/)
        .map((description) => description.replace(/^\d+[\)\.]\s*/, "").trim())
        .filter(Boolean)
    : [];

  if (!meal.idMeal) {
    return null;
  }

  const originalSourceUrl = normalizeHttpUrl(meal.strSource);
  const imageUrl = normalizeHttpUrl(meal.strMealThumb);

  return {
    id: `themealdb:${meal.idMeal}`,
    title: typeof meal.strMeal === "string" ? meal.strMeal : "Untitled recipe",
    description: typeof meal.strTags === "string" && meal.strTags.trim()
      ? meal.strTags.trim().replace(/,/g, ", ")
      : null,
    imageUrl,
    cuisine: typeof meal.strArea === "string" && meal.strArea
      ? meal.strArea
      : null,
    category: typeof meal.strCategory === "string" && meal.strCategory
      ? meal.strCategory
      : null,
    preparationTime: null,
    cookingTime: null,
    totalTime: null,
    servings: null,
    ingredients,
    instructions,
    source: {
      name: originalSourceUrl ? "Original Recipe Source" : "TheMealDB",
      url: originalSourceUrl ||
        `https://www.themealdb.com/meal/${meal.idMeal}`
    },
    provider: "themealdb"
  };
}

export async function searchRecipes(query, cuisine, clientOverride) {
  const client = clientOverride || createClient();

  let response;
  try {
    response = await client.get("/search.php", { params: { s: query } });
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Recipe provider request timed out.", 504);
    }
    throw createError("Recipe provider request failed.", 502);
  }

  const meals = Array.isArray(response.data?.meals) ? response.data.meals : [];
  const normalized = meals
    .map(normalizeMeal)
    .filter(Boolean);

  const filtered = cuisine
    ? normalized.filter((recipe) => matchesCuisine(recipe.cuisine, cuisine))
    : normalized;

  const seen = new Set();
  return filtered.filter((recipe) => {
    if (seen.has(recipe.id)) return false;
    seen.add(recipe.id);
    return true;
  });
}

export async function getRecipe(providerId, clientOverride) {
  if (!/^themealdb:\d+$/.test(providerId)) {
    throw createError("Invalid recipe provider identifier.", 400);
  }

  const client = clientOverride || createClient();
  const id = providerId.slice("themealdb:".length);

  let response;
  try {
    response = await client.get("/lookup.php", { params: { i: id } });
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Recipe provider request timed out.", 504);
    }
    throw createError("Recipe provider request failed.", 502);
  }

  const meal = Array.isArray(response.data?.meals)
    ? response.data.meals[0]
    : null;
  if (!meal) {
    const error = new Error("Recipe not found.");
    error.statusCode = 404;
    throw error;
  }

  return normalizeMeal(meal);
}
