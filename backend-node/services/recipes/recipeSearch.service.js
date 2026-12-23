import { env } from "../../config/env.js";
import {
  getProviderAdapter,
  getRecipeProvider,
  listProvidersMetadata,
  recordProviderFailure,
  recordProviderSuccess,
  resolveProviderIdFromRecipeId,
} from "./providers/index.js";
import { buildSearchIntent } from "./intent.service.js";
import { selectProviders } from "./selection.service.js";
import { aggregateFeed, aggregateSearch } from "./aggregation.service.js";

/**
 * Multi-provider recipe search.
 * Preserves existing array return value when called with `(query, cuisine)`.
 * Accepts optional `{ country, diet, limit, intent }` as third argument.
 */
export async function searchRecipes(normalizedName, cuisine, extraOptions = {}) {
  const query = typeof normalizedName === "string" ? normalizedName.trim() : "";
  const country = extraOptions.country || "";
  const diet = extraOptions.diet || "";

  if (!query && !cuisine && !country) {
    const error = new Error("A recipe search name or cuisine is required.");
    error.statusCode = 400;
    throw error;
  }

  if (!env.recipeMultiProvider) {
    const provider = getRecipeProvider();
    return provider.searchRecipes(query, cuisine);
  }

  const intent =
    extraOptions.intent ||
    buildSearchIntent({ query, cuisine, country, diet, searchType: "search" });
  const selection = selectProviders(intent, {
    capability: query ? "textSearch" : "cuisineBrowse",
  });

  if (selection.primary.length === 0) {
    const provider = getRecipeProvider();
    return provider.searchRecipes(query, cuisine);
  }

  const result = await aggregateSearch({
    intent,
    selection,
    limit: extraOptions.limit || 20,
  });

  return result.recipes;
}

export async function getFeaturedRecipe() {
  if (!env.recipeMultiProvider) {
    return getRecipeProvider().getRandomRecipe();
  }

  const selection = selectProviders({}, { capability: "featured" });
  for (const candidate of selection.all) {
    const adapter = getProviderAdapter(candidate.id);
    if (!adapter?.getRandomRecipe) continue;
    const startedAt = Date.now();
    try {
      const recipe = await adapter.getRandomRecipe();
      recordProviderSuccess(candidate.id, Date.now() - startedAt);
      return recipe;
    } catch (error) {
      recordProviderFailure(candidate.id, error?.message, Date.now() - startedAt);
    }
  }

  const error = new Error("No recipe provider could supply a featured recipe.");
  error.statusCode = 502;
  throw error;
}

export async function getRecipe(id) {
  if (!id || typeof id !== "string") {
    const error = new Error("A recipe identifier is required.");
    error.statusCode = 400;
    throw error;
  }

  const providerId = resolveProviderIdFromRecipeId(id);
  if (!providerId) {
    const error = new Error("Invalid recipe provider identifier.");
    error.statusCode = 400;
    throw error;
  }

  const adapter = getProviderAdapter(providerId);
  const startedAt = Date.now();
  try {
    const recipe = await adapter.getRecipe(id);
    recordProviderSuccess(providerId, Date.now() - startedAt);
    return recipe;
  } catch (error) {
    if (error?.statusCode !== 404 && error?.statusCode !== 400) {
      recordProviderFailure(providerId, error?.message, Date.now() - startedAt);
    }
    throw error;
  }
}

export async function getRecipeFeed(options = {}) {
  const cuisines = Array.isArray(options?.cuisines) ? options.cuisines : [];
  const limit = options?.limit || 12;

  if (!env.recipeMultiProvider) {
    return getRecipeProvider().getRecipeFeed({ cuisines, limit });
  }

  const selection = selectProviders(
    { cuisine: cuisines[0] || null },
    { capability: "feed" }
  );

  if (selection.primary.length === 0) {
    return getRecipeProvider().getRecipeFeed({ cuisines, limit });
  }

  return aggregateFeed({ cuisines, limit, selection });
}

export function getProvidersInfo() {
  return listProvidersMetadata();
}
