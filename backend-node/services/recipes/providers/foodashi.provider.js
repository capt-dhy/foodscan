import axios from "axios";
import { env } from "../../../config/env.js";

const FOODASHI_BASE_URL = "https://api.foodashi.com";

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

function toFinitePositiveNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function createClient() {
  if (!env.foodashiApiKey) {
    throw createError("Foodashi is not configured. Set FOODASHI_API_KEY.", 500);
  }
  return axios.create({
    baseURL: FOODASHI_BASE_URL,
    timeout: env.recipeProviderTimeoutMs || 10_000,
    headers: {
      "X-Api-Key": env.foodashiApiKey,
      Accept: "application/json",
    },
  });
}

async function requestJson(client, path, params) {
  try {
    return params ? await client.get(path, { params }) : await client.get(path);
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Foodashi request timed out.", 504);
    }
    if (error.response?.status === 404) {
      throw createError("Recipe not found.", 404);
    }
    if (error.response?.status === 429) {
      throw createError("Foodashi rate limit exceeded.", 429);
    }
    throw createError("Foodashi request failed.", 502);
  }
}

function normalizeIngredients(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === "string" && item.trim()) {
        return { name: item.trim(), quantity: null };
      }
      if (item && typeof item === "object") {
        const name = item.name || item.ingredient || item.title || "";
        if (!String(name).trim()) return null;
        const qty =
          item.quantity ??
          item.amount ??
          (item.measure ? String(item.measure) : null);
        const unit = item.unit ? ` ${String(item.unit).trim()}` : "";
        return {
          name: String(name).trim(),
          quantity: qty !== null && qty !== undefined && String(qty).trim()
            ? `${String(qty).trim()}${unit}`.trim()
            : null,
        };
      }
      return null;
    })
    .filter(Boolean);
}

function normalizeInstructions(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((step) => {
        if (typeof step === "string") return step.trim();
        if (step && typeof step === "object") {
          return String(step.instruction || step.text || step.step || "").trim();
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    return raw
      .split(/\r?\n+/)
      .map((line) => line.replace(/^\d+[\)\.\s]+/, "").trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Normalizes a Foodashi recipe object into the unified FoodScan recipe schema.
 */
export function normalizeFoodashiRecipe(raw) {
  if (!raw || typeof raw !== "object") return null;
  const rawId = raw.id ?? raw.recipe_id ?? raw.slug;
  if (!rawId) return null;

  const prepTime = toFinitePositiveNumber(raw.prep_time_minutes ?? raw.prepTime ?? raw.prep_time);
  const cookTime = toFinitePositiveNumber(raw.cook_time_minutes ?? raw.cookTime ?? raw.cook_time);
  const totalTime =
    toFinitePositiveNumber(raw.total_time_minutes ?? raw.totalTime ?? raw.total_time) ??
    (prepTime !== null || cookTime !== null ? (prepTime || 0) + (cookTime || 0) : null);

  const sourceUrl =
    normalizeHttpUrl(raw.source_url || raw.sourceUrl || raw.url) ||
    `https://foodashi.com/recipes/${encodeURIComponent(String(rawId))}`;

  return {
    id: `foodashi:${rawId}`,
    title: String(raw.title || raw.name || "Untitled recipe").trim(),
    description:
      typeof raw.description === "string" && raw.description.trim()
        ? raw.description.trim()
        : typeof raw.summary === "string" && raw.summary.trim()
          ? raw.summary.trim()
          : null,
    imageUrl: normalizeHttpUrl(raw.image_url || raw.imageUrl || raw.image),
    country:
      typeof raw.country === "string" && raw.country.trim()
        ? raw.country.trim()
        : null,
    cuisine:
      typeof raw.cuisine === "string" && raw.cuisine.trim()
        ? raw.cuisine.trim()
        : Array.isArray(raw.cuisines) && raw.cuisines[0]
          ? String(raw.cuisines[0]).trim()
          : null,
    category:
      typeof raw.meal_type === "string" && raw.meal_type.trim()
        ? raw.meal_type.trim()
        : typeof raw.category === "string" && raw.category.trim()
          ? raw.category.trim()
          : null,
    preparationTime: prepTime,
    cookingTime: cookTime,
    totalTime,
    servings: toFinitePositiveNumber(raw.servings),
    diet: Array.isArray(raw.diets)
      ? raw.diets.filter((d) => typeof d === "string" && d.trim())
      : Array.isArray(raw.diet)
        ? raw.diet.filter((d) => typeof d === "string" && d.trim())
        : [],
    ingredients: normalizeIngredients(raw.ingredients),
    instructions: normalizeInstructions(raw.instructions || raw.steps),
    source: {
      name: "Foodashi",
      url: sourceUrl,
    },
    provider: "foodashi",
    providerInfo: {
      id: "foodashi",
      name: "Foodashi",
      license: "Foodashi Terms",
      attributionRequired: true,
    },
  };
}

function extractList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.recipes)) return data.recipes;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

export async function searchRecipes(query, options = {}, clientOverride) {
  const client = clientOverride || createClient();
  const normalizedOpts = typeof options === "string" ? { cuisine: options } : (options || {});
  const searchQuery = typeof query === "string" ? query.trim() : "";
  const cuisine = normalizedOpts.cuisine || "";
  const country = normalizedOpts.country || "";
  const diet = normalizedOpts.diet || "";
  const limit = Math.max(1, Math.min(20, Number(normalizedOpts.limit) || 10));

  let response;
  if (country && !searchQuery && !diet) {
    response = await requestJson(client, "/api/recipes/by-country", {
      country,
      limit,
    });
  } else if (country || diet) {
    response = await requestJson(client, "/api/recipes/filter", {
      ...(searchQuery ? { q: searchQuery } : {}),
      ...(cuisine ? { cuisine } : {}),
      ...(country ? { country } : {}),
      ...(diet ? { diet } : {}),
      limit,
    });
  } else {
    response = await requestJson(client, "/api/recipes", {
      ...(searchQuery ? { q: searchQuery } : {}),
      ...(cuisine ? { cuisine } : {}),
      limit,
    });
  }

  return extractList(response?.data).map(normalizeFoodashiRecipe).filter(Boolean);
}

export async function getRecipe(providerId, clientOverride) {
  if (!/^foodashi:[^/\s]+$/i.test(providerId)) {
    throw createError("Invalid Foodashi recipe identifier.", 400);
  }
  const id = providerId.slice("foodashi:".length);
  const client = clientOverride || createClient();
  const response = await requestJson(client, `/api/recipes/${encodeURIComponent(id)}`);
  const raw = response?.data?.recipe || response?.data?.data || response?.data;
  const recipe = normalizeFoodashiRecipe(raw);
  if (!recipe) {
    throw createError("Recipe not found.", 404);
  }
  return recipe;
}

export async function getRandomRecipe(clientOverride) {
  const client = clientOverride || createClient();
  const response = await requestJson(client, "/api/recipes", { random: true, limit: 1 });
  const raw = extractList(response?.data)[0];
  const recipe = normalizeFoodashiRecipe(raw);
  if (!recipe) {
    throw createError("Foodashi returned no featured recipe.", 502);
  }
  return recipe;
}

export async function getRecipeFeed({ cuisines = [], limit = 12 } = {}, clientOverride) {
  const client = clientOverride || createClient();
  const safeLimit = Math.max(1, Math.min(30, Number(limit) || 12));
  const list = Array.isArray(cuisines) ? cuisines.filter(Boolean) : [];
  if (list.length === 0) {
    return searchRecipes("", { limit: safeLimit }, client);
  }
  const perCuisine = Math.max(1, Math.ceil(safeLimit / list.length));
  const results = await Promise.all(
    list.slice(0, 4).map((cuisine) =>
      searchRecipes("", { cuisine, limit: perCuisine }, client).catch(() => [])
    )
  );
  return results.flat().slice(0, safeLimit);
}
