import * as themealdb from "./themealdb.provider.js";
import * as forkue from "./forkue.provider.js";
import * as foodashi from "./foodashi.provider.js";
import { env } from "../../../config/env.js";
import {
  getProviderMetadata,
  isProviderAvailable,
  listProvidersMetadata,
  PROVIDER_REGISTRY,
  PRIORITY_COUNTRIES,
  recordProviderFailure,
  recordProviderSuccess,
  resetProviderHealth,
} from "./registry.js";

const ADAPTERS = {
  forkue,
  themealdb,
  foodashi,
};

export function getProviderAdapter(providerId) {
  return ADAPTERS[providerId] || null;
}

export function getAllProviderAdapters() {
  return { ...ADAPTERS };
}

export function resolveProviderIdFromRecipeId(recipeId) {
  if (typeof recipeId !== "string") return null;
  const separatorIndex = recipeId.indexOf(":");
  if (separatorIndex <= 0) return null;
  const prefix = recipeId.slice(0, separatorIndex).toLowerCase();
  return ADAPTERS[prefix] ? prefix : null;
}

/**
 * Backward-compatible single-provider getter.
 * Defaults to Forkue when RECIPE_PROVIDER=multi (or themealdb if explicitly configured).
 */
export function getRecipeProvider(providerId) {
  const id = providerId || (env.recipeProvider === "multi" ? "forkue" : env.recipeProvider);
  const adapter = getProviderAdapter(id);
  if (!adapter) {
    const error = new Error("The configured recipe provider is not supported.");
    error.statusCode = 500;
    throw error;
  }
  return adapter;
}

export {
  getProviderMetadata,
  isProviderAvailable,
  listProvidersMetadata,
  PROVIDER_REGISTRY,
  PRIORITY_COUNTRIES,
  recordProviderFailure,
  recordProviderSuccess,
  resetProviderHealth,
};
