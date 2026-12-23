import axios from "axios";
import { env } from "../../../config/env.js";

const REQUEST_TIMEOUT_MS = 12_000;
const MAX_CUISINE_AREAS = 8;

const CUISINE_ALIASES = {
  "west african": ["nigerian", "ghanaian", "senegalese", "ivorian", "sierra leonean", "liberian", "gambian", "togolese", "beninese", "burkinabe", "malian", "nigerien", "guinean"],
  "east african": ["kenyan", "ethiopian", "tanzanian", "ugandan", "rwandan", "burundian", "somali", "eritrean"],
  "north african": ["moroccan", "egyptian", "tunisian", "algerian", "libyan", "sudanese"],
  "southern african": ["south african", "zimbabwean", "zambian", "botswanan", "namibian", "mozambican", "malawian", "lesotho", "swazi"],
  "central african": ["cameroonian", "congolese", "gabonese", "chadian", "central african"],
  african: [
    "nigerian", "ghanaian", "senegalese", "ivorian", "sierra leonean",
    "liberian", "gambian", "togolese", "beninese", "burkinabe", "malian",
    "nigerien", "guinean", "kenyan", "ethiopian", "tanzanian", "ugandan",
    "rwandan", "burundian", "somali", "eritrean", "moroccan", "egyptian",
    "tunisian", "algerian", "libyan", "sudanese", "south african",
    "zimbabwean", "zambian", "motswana", "botswanan", "namibian",
    "mozambican", "malawian", "lesotho", "swazi", "cameroonian",
    "congolese", "gabonese", "chadian", "central african"
  ],
  asian: [
    "afghan", "armenian", "azerbaijani", "bangladeshi", "bhutanese",
    "bruneian", "cambodian", "chinese", "filipino", "georgian", "indian",
    "indonesian", "iranian", "iraqi", "israeli", "japanese", "jordanian",
    "kazakh", "korean", "kyrgyz", "laotian", "lebanese", "malaysian",
    "maldivian", "mongolian", "nepalese", "pakistani", "palestinian",
    "singaporean", "sri lankan", "syrian", "taiwanese", "tajik",
    "thai", "turkish", "turkmen", "uzbek", "vietnamese", "yemeni"
  ],
  european: [
    "albanian", "andorran", "austrian", "belarusian", "belgian",
    "bosnian", "british", "bulgarian", "croatian", "cypriot", "czech",
    "danish", "dutch", "estonian", "faroese", "finnish", "french",
    "german", "greek", "hungarian", "icelandic", "irish", "italian",
    "kosovan", "latvian", "liechtensteiner", "lithuanian", "luxembourgish",
    "maltese", "moldovan", "monégasque", "montenegrin", "norwegian",
    "polish", "portuguese", "romanian", "russian", "serbian", "slovak",
    "slovenian", "spanish", "swedish", "swiss", "ukrainian"
  ],
  american: [
    "american", "canadian", "mexican", "argentine", "brazilian",
    "chilean", "colombian", "costa rican", "cuban", "dominican",
    "jamaican", "peruvian", "puerto rican", "venezuelan"
  ]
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

async function requestProvider(client, path, params) {
  try {
    return params
      ? await client.get(path, { params })
      : await client.get(path);
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Recipe provider request timed out.", 504);
    }
    throw createError("Recipe provider request failed.", 502);
  }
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
  const searchName = typeof query === "string" ? query.trim() : "";

  if (!searchName) {
    if (!cuisine) {
      throw createError("A recipe search name or cuisine is required.", 400);
    }

    const areaResponse = await requestProvider(client, "/list.php", { a: "list" });
    const areas = Array.isArray(areaResponse.data?.meals)
      ? areaResponse.data.meals
          .map((area) => area?.strArea)
          .filter((area) => typeof area === "string" && area.trim())
      : [];
    const cuisineKey = cuisine.trim().toLowerCase();
    const preferredAreas = CUISINE_ALIASES[cuisineKey] || [cuisineKey];
    const matchingAreas = [...new Set(areas)]
      .filter((area) => matchesCuisine(area, cuisine))
      .sort((left, right) => {
        const leftIndex = preferredAreas.indexOf(left.toLowerCase());
        const rightIndex = preferredAreas.indexOf(right.toLowerCase());
        return (leftIndex < 0 ? Number.MAX_SAFE_INTEGER : leftIndex) -
          (rightIndex < 0 ? Number.MAX_SAFE_INTEGER : rightIndex);
      })
      .slice(0, MAX_CUISINE_AREAS);
    const mealsByArea = await Promise.all(
      matchingAreas.map(async (area) => {
        const response = await requestProvider(client, "/filter.php", { a: area });
        return (Array.isArray(response.data?.meals) ? response.data.meals : [])
          .map((meal) => {
            if (!meal?.idMeal) return null;
            return {
              id: `themealdb:${meal.idMeal}`,
              title: typeof meal.strMeal === "string" ? meal.strMeal : "Untitled recipe",
              description: null,
              imageUrl: normalizeHttpUrl(meal.strMealThumb),
              cuisine: area,
              category: null,
              preparationTime: null,
              cookingTime: null,
              totalTime: null,
              servings: null,
              provider: "themealdb"
            };
          })
          .filter(Boolean);
      })
    );
    const seen = new Set();
    return mealsByArea.flat().filter((recipe) => {
      if (seen.has(recipe.id)) return false;
      seen.add(recipe.id);
      return true;
    });
  }

  const response = await requestProvider(client, "/search.php", { s: searchName });
  let meals = Array.isArray(response.data?.meals) ? response.data.meals : [];
  if (meals.length === 0) {
    const areaMeals = await getMealsByArea(searchName, 12, client);
    if (areaMeals.length) return cuisine
      ? areaMeals.filter((recipe) => matchesCuisine(recipe.cuisine, cuisine))
      : areaMeals;
    const categoryMeals = await getMealsByCategory(searchName, 12, client);
    if (categoryMeals.length) meals = categoryMeals;
  }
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

export async function getRandomRecipe(clientOverride) {
  const client = clientOverride || createClient();
  const response = await requestProvider(client, "/random.php");
  const meal = Array.isArray(response.data?.meals)
    ? response.data.meals[0]
    : null;
  const recipe = normalizeMeal(meal);
  if (!recipe) {
    throw createError("Recipe provider returned no featured recipe.", 502);
  }
  return recipe;
}

const DEFAULT_FEED_AREAS = ["Nigerian", "Ghanaian", "Kenyan", "Moroccan", "Japanese", "Italian", "Mexican", "British", "American", "Indian"];

function uniqueById(recipes, limit = Infinity) {
  const seen = new Set();
  return recipes.filter((recipe) => {
    if (!recipe?.id || seen.has(recipe.id) || seen.size >= limit) return false;
    seen.add(recipe.id);
    return true;
  });
}

async function hydrateMeals(meals, limit, client) {
  const candidateIds = uniqueById(meals.filter((meal) => meal?.idMeal).map((meal) => ({ id: `themealdb:${meal.idMeal}` }))).slice(0, limit);
  const recipes = await Promise.all(candidateIds.map(({ id }) => getRecipe(id, client).catch(() => null)));
  return uniqueById(recipes.filter(Boolean), limit);
}

function cuisineAreaTerms(area) {
  const normalized = String(area || "").trim();
  const aliases = CUISINE_ALIASES[normalized.toLowerCase()];
  return (aliases?.length ? aliases : [normalized])
    .map((term) => term.replace(/\b\w/g, (letter) => letter.toUpperCase()));
}

export async function getMealsByArea(area, limit = 12, clientOverride) {
  const client = clientOverride || createClient();
  const requestedArea = String(area || "").trim();
  if (!requestedArea) return [];
  const meals = [];

  for (const areaTerm of cuisineAreaTerms(requestedArea)) {
    const response = await requestProvider(client, "/filter.php", { a: areaTerm });
    meals.push(...(Array.isArray(response.data?.meals) ? response.data.meals : []));
    if (uniqueById(meals.map((meal) => ({ id: meal.idMeal }))).length >= limit) break;
  }

  if (!meals.length) {
    const response = await requestProvider(client, "/search.php", { s: requestedArea });
    meals.push(...(Array.isArray(response.data?.meals) ? response.data.meals : []));
  }

  const recipes = await hydrateMeals(meals, limit, client);
  return requestedArea.toLowerCase() === "nigerian"
    ? recipes.filter((recipe) => matchesCuisine(recipe.cuisine, "Nigerian"))
    : recipes;
}

export async function getMealsByCategory(category, limit = 12, clientOverride) {
  const client = clientOverride || createClient();
  if (!String(category || "").trim()) return [];
  const response = await requestProvider(client, "/filter.php", { c: String(category).trim() });
  const meals = Array.isArray(response.data?.meals) ? response.data.meals : [];
  return hydrateMeals(meals, limit, client);
}

export async function getRecipeFeed({ cuisines = [], limit = 12 } = {}, clientOverride) {
  const client = clientOverride || createClient();
  const safeLimit = Math.max(1, Math.min(30, Number(limit) || 12));
  const requested = Array.isArray(cuisines) ? cuisines.map((item) => String(item).trim()).filter(Boolean) : [];
  const feed = [];
  for (const area of requested.length ? requested : DEFAULT_FEED_AREAS) {
    if (feed.length >= safeLimit) break;
    feed.push(...await getMealsByArea(area, safeLimit - feed.length, client));
  }
  return uniqueById(feed, safeLimit);
}

export async function getRecipe(providerId, clientOverride) {
  if (!/^themealdb:\d+$/.test(providerId)) {
    throw createError("Invalid recipe provider identifier.", 400);
  }

  const client = clientOverride || createClient();
  const id = providerId.slice("themealdb:".length);

  const response = await requestProvider(client, "/lookup.php", { i: id });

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
