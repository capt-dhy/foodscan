import { env } from "../../config/env.js";
import {
  getProviderAdapter,
  recordProviderFailure,
  recordProviderSuccess,
} from "./providers/index.js";

const DEFAULT_MIN_RESULTS_BEFORE_FALLBACK = 6;
const MAX_CACHE_ENTRIES = 200;

const cache = new Map();
const inFlightRequests = new Map();

function getCacheKey(prefix, payload) {
  return `${prefix}:${JSON.stringify(payload)}`;
}

function readCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function writeCache(key, value, ttlMs = env.recipeCacheTtlMs) {
  if (ttlMs <= 0) return;
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function clearAggregationCache() {
  cache.clear();
  inFlightRequests.clear();
}

function normalizeTitleKey(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Validates required fields and ensures normalized nullable defaults.
 * Never fabricates missing times, servings, or ingredients.
 */
export function validateAndNormalizeRecipe(recipe) {
  if (!recipe || typeof recipe !== "object") return null;
  const id = typeof recipe.id === "string" ? recipe.id.trim() : "";
  const title = typeof recipe.title === "string" ? recipe.title.trim() : "";
  if (!id || !title) return null;

  const providerId =
    typeof recipe.provider === "string" && recipe.provider.trim()
      ? recipe.provider.trim()
      : id.includes(":")
        ? id.split(":")[0]
        : "unknown";

  return {
    id,
    title,
    description: typeof recipe.description === "string" && recipe.description.trim() ? recipe.description.trim() : null,
    imageUrl: typeof recipe.imageUrl === "string" && /^https?:\/\//i.test(recipe.imageUrl.trim()) ? recipe.imageUrl.trim() : null,
    country: typeof recipe.country === "string" && recipe.country.trim() ? recipe.country.trim() : null,
    cuisine: typeof recipe.cuisine === "string" && recipe.cuisine.trim() ? recipe.cuisine.trim() : null,
    category: typeof recipe.category === "string" && recipe.category.trim() ? recipe.category.trim() : null,
    preparationTime: Number.isFinite(recipe.preparationTime) && recipe.preparationTime > 0 ? recipe.preparationTime : null,
    cookingTime: Number.isFinite(recipe.cookingTime) && recipe.cookingTime > 0 ? recipe.cookingTime : null,
    totalTime: Number.isFinite(recipe.totalTime) && recipe.totalTime > 0 ? recipe.totalTime : null,
    servings: Number.isFinite(recipe.servings) && recipe.servings > 0 ? recipe.servings : null,
    diet: Array.isArray(recipe.diet) ? recipe.diet : [],
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    instructions: Array.isArray(recipe.instructions) ? recipe.instructions : [],
    source: {
      name: recipe.source?.name || providerId,
      url: recipe.source?.url || null,
    },
    provider: providerId,
    providerInfo: recipe.providerInfo || {
      id: providerId,
      name: providerId,
      attributionRequired: true,
    },
  };
}

function completenessScore(recipe) {
  let score = 0;
  if (recipe.imageUrl) score += 2;
  if (recipe.description) score += 1;
  if (recipe.cuisine || recipe.country) score += 1;
  if (recipe.category) score += 1;
  if (recipe.preparationTime || recipe.cookingTime || recipe.totalTime) score += 2;
  if (recipe.servings) score += 1;
  if (recipe.ingredients.length > 0) score += 2;
  if (recipe.instructions.length > 0) score += 3;
  if (recipe.source?.url) score += 1;
  return score;
}

function relevanceScore(recipe, intent = {}) {
  let score = completenessScore(recipe);
  const title = recipe.title.toLowerCase();
  const cuisine = String(recipe.cuisine || recipe.country || "").toLowerCase();
  const query = String(intent.query || intent.originalQuery || "").toLowerCase().trim();

  if (query) {
    if (title === query) score += 40;
    else if (title.includes(query)) score += 25;
    else {
      const terms = query.split(/\s+/).filter((t) => t.length > 2);
      const matches = terms.filter((t) => title.includes(t)).length;
      score += matches * 8;
    }
  }

  const targetCuisine = String(intent.cuisine || intent.country || "").toLowerCase().trim();
  if (targetCuisine && cuisine && (cuisine.includes(targetCuisine) || targetCuisine.includes(cuisine))) {
    score += 20;
  }

  if (intent.dietaryPreference && Array.isArray(recipe.diet)) {
    if (recipe.diet.some((d) => d.toLowerCase() === intent.dietaryPreference.toLowerCase())) {
      score += 12;
    }
  }

  return score;
}

/**
 * Deduplicates recipes by ID and normalized title, keeping the most complete record.
 */
export function deduplicateAndRank(recipes, intent = {}) {
  const byId = new Map();
  for (const raw of recipes) {
    const normalized = validateAndNormalizeRecipe(raw);
    if (!normalized) continue;
    const existing = byId.get(normalized.id);
    if (!existing || completenessScore(normalized) > completenessScore(existing)) {
      byId.set(normalized.id, normalized);
    }
  }

  const byTitle = new Map();
  for (const recipe of byId.values()) {
    const key = normalizeTitleKey(recipe.title);
    if (!key) continue;
    const existing = byTitle.get(key);
    if (!existing || completenessScore(recipe) > completenessScore(existing)) {
      byTitle.set(key, recipe);
    }
  }

  return [...byTitle.values()].sort(
    (a, b) => relevanceScore(b, intent) - relevanceScore(a, intent)
  );
}

async function runWithTimeout(promise, timeoutMs, label) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const err = new Error(`${label} timed out after ${timeoutMs}ms.`);
          err.statusCode = 504;
          reject(err);
        }, timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function executeWithConcurrency(tasks, maxConcurrency) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < tasks.length) {
      const current = index;
      index += 1;
      results[current] = await tasks[current]();
    }
  }

  const workerCount = Math.min(Math.max(1, maxConcurrency), tasks.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

async function invokeProvider(providerId, executor, { timeoutMs, adapterLookup }) {
  const adapter = adapterLookup(providerId);
  if (!adapter) {
    return { providerId, ok: false, recipes: [], error: "Adapter not found.", latencyMs: 0 };
  }

  const startedAt = Date.now();
  try {
    const rawRecipes = await runWithTimeout(executor(adapter), timeoutMs, providerId);
    const latencyMs = Date.now() - startedAt;
    recordProviderSuccess(providerId, latencyMs);
    return {
      providerId,
      ok: true,
      recipes: Array.isArray(rawRecipes) ? rawRecipes : [],
      error: null,
      latencyMs,
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    recordProviderFailure(providerId, error?.message || "Provider failed", latencyMs);
    return {
      providerId,
      ok: false,
      recipes: [],
      error: error?.message || "Provider failed",
      latencyMs,
    };
  }
}

/**
 * Queries selected providers with error isolation, caching, request deduplication,
 * fallback expansion, deduplication, and relevance/completeness ranking.
 */
export async function aggregateSearch({
  intent,
  selection,
  limit = 20,
  minResultsBeforeFallback = DEFAULT_MIN_RESULTS_BEFORE_FALLBACK,
  timeoutMs = env.recipeProviderTimeoutMs,
  maxConcurrency = env.recipeMaxConcurrentProviders,
  cacheTtlMs = env.recipeCacheTtlMs,
  adapterLookup = getProviderAdapter,
}) {
  const cacheKey = getCacheKey("search", {
    q: intent.query,
    cuisine: intent.cuisine,
    country: intent.country,
    diet: intent.dietaryPreference,
    providers: selection.primary.map((p) => p.id),
    limit,
  });

  const cached = readCache(cacheKey);
  if (cached) {
    return { ...cached, cacheHit: true };
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const promise = (async () => {
    const queryOptions = {
      cuisine: intent.cuisine || undefined,
      country: intent.country || undefined,
      diet: intent.dietaryPreference || undefined,
      limit,
    };

    const callAdapter = (providerId) =>
      invokeProvider(
        providerId,
        (adapter) =>
          providerId === "themealdb"
            ? adapter.searchRecipes(intent.query, intent.cuisine || intent.country)
            : adapter.searchRecipes(intent.query, queryOptions),
        { timeoutMs, adapterLookup }
      );

    const primaryResults = await executeWithConcurrency(
      selection.primary.map((p) => () => callAdapter(p.id)),
      maxConcurrency
    );

    const allAttempts = [...primaryResults];
    let combinedRaw = primaryResults.flatMap((r) => r.recipes);
    let ranked = deduplicateAndRank(combinedRaw, intent);

    // Fallback expansion when primary providers return fewer results than threshold
    if (ranked.length < minResultsBeforeFallback && selection.fallback.length > 0) {
      const fallbackResults = await executeWithConcurrency(
        selection.fallback.map((p) => () => callAdapter(p.id)),
        maxConcurrency
      );
      allAttempts.push(...fallbackResults);
      combinedRaw = combinedRaw.concat(fallbackResults.flatMap((r) => r.recipes));
      ranked = deduplicateAndRank(combinedRaw, intent);
    }

    const finalRecipes = ranked.slice(0, limit);
    const providersSummary = allAttempts.map(({ providerId, ok, recipes, error, latencyMs }) => ({
      id: providerId,
      ok,
      count: recipes.length,
      latencyMs,
      ...(error ? { error } : {}),
    }));

    const payload = {
      recipes: finalRecipes,
      total: finalRecipes.length,
      providers: providersSummary,
      cacheHit: false,
    };

    if (finalRecipes.length > 0) {
      writeCache(cacheKey, payload, cacheTtlMs);
    }

    return payload;
  })();

  inFlightRequests.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

export async function aggregateFeed({
  cuisines = [],
  limit = 12,
  selection,
  timeoutMs = env.recipeProviderTimeoutMs,
  maxConcurrency = env.recipeMaxConcurrentProviders,
  cacheTtlMs = env.recipeCacheTtlMs,
  adapterLookup = getProviderAdapter,
}) {
  const safeLimit = Math.max(1, Math.min(30, Number(limit) || 12));
  const cacheKey = getCacheKey("feed", {
    cuisines: cuisines.map((c) => String(c).toLowerCase()).sort(),
    limit: safeLimit,
    providers: selection.primary.map((p) => p.id),
  });

  const cached = readCache(cacheKey);
  if (cached) {
    return cached;
  }

  const attempts = await executeWithConcurrency(
    selection.primary.map((p) => () =>
      invokeProvider(
        p.id,
        (adapter) => adapter.getRecipeFeed({ cuisines, limit: safeLimit }),
        { timeoutMs, adapterLookup }
      )
    ),
    maxConcurrency
  );

  const combined = attempts.flatMap((r) => r.recipes);
  const ranked = deduplicateAndRank(combined, {
    cuisine: cuisines[0] || "",
  }).slice(0, safeLimit);

  if (ranked.length > 0) {
    writeCache(cacheKey, ranked, cacheTtlMs);
  }

  return ranked;
}
