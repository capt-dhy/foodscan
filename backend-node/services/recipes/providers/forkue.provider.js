import axios from "axios";
import { env } from "../../../config/env.js";

const FORKUE_BASE_URL = "https://forkue.com";
const MAX_HYDRATED_RESULTS = 8;

const CUISINE_TO_FORKUE_SLUGS = {
  nigerian: ["nigerian"],
  nigeria: ["nigerian"],
  ghanaian: ["ghanaian"],
  ghana: ["ghanaian"],
  "south african": ["south-african"],
  "south africa": ["south-african"],
  ethiopian: ["ethiopian"],
  ethiopia: ["ethiopian"],
  kenyan: ["kenyan"],
  kenya: ["kenyan"],
  moroccan: ["moroccan"],
  morocco: ["moroccan"],
  egyptian: ["egyptian"],
  egypt: ["egyptian"],
  senegalese: ["senegalese"],
  senegal: ["senegalese"],
  cameroonian: ["cameroonian"],
  cameroon: ["cameroonian"],
  tanzanian: ["tanzanian"],
  tanzania: ["tanzanian"],
  algerian: ["algerian"],
  algeria: ["algerian"],
  tunisian: ["tunisian"],
  tunisia: ["tunisian"],
  ugandan: ["ugandan"],
  uganda: ["ugandan"],
  ivorian: ["ivorian"],
  "cote d'ivoire": ["ivorian"],
  "côte d'ivoire": ["ivorian"],
  "ivory coast": ["ivorian"],
  "west african": ["nigerian", "ghanaian", "senegalese", "ivorian"],
  "east african": ["ethiopian", "kenyan", "tanzanian", "ugandan"],
  "north african": ["moroccan", "egyptian", "algerian", "tunisian"],
  african: ["nigerian", "ghanaian", "south-african", "ethiopian", "kenyan", "moroccan", "egyptian", "senegalese"],
  italian: ["italian"],
  italy: ["italian"],
  chinese: ["chinese"],
  china: ["chinese"],
  indian: ["indian"],
  india: ["indian"],
  japanese: ["japanese"],
  japan: ["japanese"],
  mexican: ["mexican"],
  mexico: ["mexican"],
  thai: ["thai"],
  thailand: ["thai"],
  french: ["french"],
  france: ["french"],
  turkish: ["turkish"],
  turkey: ["turkish"],
  korean: ["korean"],
  "south korea": ["korean"],
  american: ["american"],
  "united states": ["american"],
  usa: ["american"],
  asian: ["chinese", "indian", "japanese", "thai", "korean"],
};

const DEFAULT_FEED_SLUGS = [
  "nigerian",
  "ghanaian",
  "kenyan",
  "ethiopian",
  "moroccan",
  "senegalese",
  "italian",
  "japanese",
  "indian",
];

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function createClient() {
  return axios.create({
    baseURL: FORKUE_BASE_URL,
    timeout: env.recipeProviderTimeoutMs || 10_000,
    headers: {
      Accept: "application/json, text/markdown;q=0.9, text/plain;q=0.8",
      "User-Agent": "FoodScan/1.0 (+https://foodscan.app)",
    },
  });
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

function resolveCuisineSlugs(value) {
  const key = String(value || "").trim().toLowerCase();
  if (!key) return [];
  if (CUISINE_TO_FORKUE_SLUGS[key]) {
    return CUISINE_TO_FORKUE_SLUGS[key];
  }
  return [key.replace(/\s+/g, "-")];
}

/**
 * Extracts numbered cooking steps from Forkue recipe markdown (`## Method`).
 */
export function parseMethodFromMarkdown(markdown) {
  if (typeof markdown !== "string" || !markdown.trim()) {
    return [];
  }

  const sectionMatch = markdown.match(/##\s*(?:Method|Instructions|Directions)\s*\r?\n([\s\S]*?)(?=\r?\n##\s+|$)/i);
  if (!sectionMatch) {
    return [];
  }

  return sectionMatch[1]
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^\d+[\)\.\s]+/, "").replace(/^[-*]\s+/, "").trim())
    .filter(Boolean);
}

/**
 * Formats Forkue structured `measures` (preferred) or raw `ingredients` strings into `{ name, quantity }`.
 */
export function normalizeForkueIngredients(card) {
  if (Array.isArray(card?.measures) && card.measures.length > 0) {
    return card.measures
      .map((item) => {
        if (!item?.n) return null;
        const name = item.p ? `${item.n}, ${item.p}` : String(item.n).trim();
        const qtyParts = [];
        if (item.a !== null && item.a !== undefined && item.a !== "") {
          qtyParts.push(String(item.a).trim());
        }
        if (item.u && String(item.u).trim()) {
          qtyParts.push(String(item.u).trim());
        }
        return {
          name: name.trim(),
          quantity: qtyParts.length > 0 ? qtyParts.join(" ") : null,
        };
      })
      .filter(Boolean);
  }

  if (Array.isArray(card?.ingredients)) {
    return card.ingredients
      .filter((item) => typeof item === "string" && item.trim())
      .map((item) => ({ name: item.trim(), quantity: null }));
  }

  return [];
}

/**
 * Normalizes a Forkue Open Kitchen recipe card (+ optional markdown instructions) into FoodScan format.
 */
export function normalizeForkueCard(card, instructions = []) {
  if (!card || typeof card !== "object" || !card.id) {
    return null;
  }

  const pageUrl =
    normalizeHttpUrl(card.url) || `${FORKUE_BASE_URL}/recipe/${card.id}/`;
  const imageUrl = normalizeHttpUrl(card.image?.url || card.image?.thumb);
  const prepTime = toFinitePositiveNumber(card.minutes?.prep);
  const cookTime = toFinitePositiveNumber(card.minutes?.cook);
  const totalTime =
    toFinitePositiveNumber(card.minutes?.total) ??
    (prepTime !== null || cookTime !== null
      ? (prepTime || 0) + (cookTime || 0)
      : null);

  return {
    id: `forkue:${card.id}`,
    title: typeof card.name === "string" && card.name.trim() ? card.name.trim() : "Untitled recipe",
    description:
      typeof card.description === "string" && card.description.trim()
        ? card.description.trim()
        : null,
    imageUrl,
    country: null,
    cuisine:
      typeof card.cuisine === "string" && card.cuisine.trim()
        ? card.cuisine.trim()
        : null,
    category:
      typeof card.course === "string" && card.course.trim()
        ? card.course.trim()
        : null,
    preparationTime: prepTime,
    cookingTime: cookTime,
    totalTime,
    servings: toFinitePositiveNumber(card.servings),
    diet: Array.isArray(card.diet)
      ? card.diet.filter((d) => typeof d === "string" && d.trim())
      : [],
    ingredients: normalizeForkueIngredients(card),
    instructions: Array.isArray(instructions) ? instructions : [],
    source: {
      name: "Forkue",
      url: pageUrl,
    },
    provider: "forkue",
    providerInfo: {
      id: "forkue",
      name: "Forkue Open Kitchen",
      license: card.license || "CC-BY-4.0",
      attributionRequired: true,
      attribution: card.attribution || `${card.name || card.id} by Forkue`,
    },
  };
}

function matchesDiet(recipe, diet) {
  if (!diet) return true;
  const target = String(diet).trim().toLowerCase();
  if (!target) return true;
  if (!Array.isArray(recipe?.diet) || recipe.diet.length === 0) return false;
  return recipe.diet.some((d) => d.toLowerCase() === target);
}

async function fetchRecipeCard(client, slug) {
  const response = await client.get(`/open/v1/recipes/${encodeURIComponent(slug)}.json`);
  return response?.data || null;
}

async function fetchRecipeMarkdown(client, slug) {
  try {
    const response = await client.get(`/recipe/${encodeURIComponent(slug)}/index.md`, {
      responseType: "text",
    });
    return typeof response?.data === "string" ? response.data : "";
  } catch {
    return "";
  }
}

async function requestJson(client, path, params) {
  try {
    return params ? await client.get(path, { params }) : await client.get(path);
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Forkue request timed out.", 504);
    }
    throw createError("Forkue request failed.", 502);
  }
}

async function hydrateForkueSlugs(client, items, limit, preloadedMarkdownBySlug = new Map()) {
  const unique = [];
  const seen = new Set();
  for (const item of items) {
    const slug = item?.slug || item?.id;
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    unique.push(slug);
    if (unique.length >= limit) break;
  }

  const hydrated = await Promise.all(
    unique.map(async (slug) => {
      try {
        const card = await fetchRecipeCard(client, slug);
        if (!card) return null;
        const preloaded = preloadedMarkdownBySlug.get(slug);
        const markdown = preloaded !== undefined ? preloaded : "";
        const instructions = markdown ? parseMethodFromMarkdown(markdown) : [];
        return normalizeForkueCard(card, instructions);
      } catch {
        return null;
      }
    })
  );

  return hydrated.filter(Boolean);
}

export async function searchRecipes(query, options = {}, clientOverride) {
  const client = clientOverride || createClient();
  const normalizedOpts = typeof options === "string" ? { cuisine: options } : (options || {});
  const searchQuery = typeof query === "string" ? query.trim() : "";
  const cuisine = normalizedOpts.cuisine || normalizedOpts.country || "";
  const diet = normalizedOpts.diet || "";
  const limit = Math.max(1, Math.min(20, Number(normalizedOpts.limit) || MAX_HYDRATED_RESULTS));

  const results = [];
  const markdownBySlug = new Map();

  // 1. If a dish/text query is supplied, call Forkue's dish search API
  if (searchQuery) {
    try {
      const response = await requestJson(client, "/api/recipe.php", {
        q: searchQuery,
        full: 1,
      });
      const rawMatches = Array.isArray(response?.data?.recipes)
        ? response.data.recipes
        : [];
      for (const match of rawMatches) {
        if (match?.slug && typeof match.recipe_markdown === "string") {
          markdownBySlug.set(match.slug, match.recipe_markdown);
        }
      }
      const hydrated = await hydrateForkueSlugs(client, rawMatches, limit, markdownBySlug);
      results.push(...hydrated);
    } catch {
      // Fall through to cuisine browse if available
    }
  }

  // 2. If browsing by cuisine/country or search yielded few results, browse Forkue's cuisine index
  if (cuisine && results.length < limit) {
    const slugs = resolveCuisineSlugs(cuisine);
    for (const slug of slugs) {
      if (results.length >= limit) break;
      try {
        const res = await requestJson(client, `/open/v1/cuisines/${encodeURIComponent(slug)}.json`);
        const cards = Array.isArray(res?.data?.recipes) ? res.data.recipes : [];
        const hydrated = await hydrateForkueSlugs(client, cards, limit - results.length);
        results.push(...hydrated);
      } catch {
        // Cuisine slug not present in Forkue — skip cleanly
      }
    }
  }

  // 3. Deduplicate & apply optional dietary filter using Forkue's verified diet metadata
  const seen = new Set();
  return results.filter((recipe) => {
    if (!recipe?.id || seen.has(recipe.id)) return false;
    seen.add(recipe.id);
    if (!matchesDiet(recipe, diet)) return false;
    if (cuisine && searchQuery) {
      const requested = cuisine.toLowerCase();
      const targetSlugs = resolveCuisineSlugs(requested);
      const recipeCuisine = String(recipe.cuisine || "").toLowerCase();
      if (
        recipeCuisine &&
        !recipeCuisine.includes(requested) &&
        !targetSlugs.some((s) => recipeCuisine.includes(s.replace(/-/g, " ")))
      ) {
        // Keep exact dish matches even when cuisine differs slightly only if no cuisine match exists later
        return true;
      }
    }
    return true;
  });
}

export async function getRecipe(providerId, clientOverride) {
  if (!/^forkue:[a-z0-9-]+$/i.test(providerId)) {
    throw createError("Invalid Forkue recipe identifier.", 400);
  }
  const slug = providerId.slice("forkue:".length);
  const client = clientOverride || createClient();

  let card;
  try {
    card = await fetchRecipeCard(client, slug);
  } catch (error) {
    if (error.response?.status === 404) {
      throw createError("Recipe not found.", 404);
    }
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Forkue request timed out.", 504);
    }
    throw createError("Forkue request failed.", 502);
  }

  if (!card) {
    throw createError("Recipe not found.", 404);
  }

  const markdown = await fetchRecipeMarkdown(client, slug);
  const instructions = parseMethodFromMarkdown(markdown);
  const normalized = normalizeForkueCard(card, instructions);
  if (!normalized) {
    throw createError("Recipe not found.", 404);
  }
  return normalized;
}

export async function getRandomRecipe(clientOverride) {
  const client = clientOverride || createClient();
  const response = await requestJson(client, "/open/v1/today.json");
  const todayList = Array.isArray(response?.data?.days)
    ? response.data.days
    : Array.isArray(response?.data?.recipes)
      ? response.data.recipes
      : [];
  const candidate = todayList[0]?.recipe || todayList[0];
  const slug = candidate?.slug || candidate?.id;
  if (!slug) {
    throw createError("Forkue returned no featured recipe.", 502);
  }
  return getRecipe(`forkue:${slug}`, client);
}

export async function getRecipeFeed({ cuisines = [], limit = 12 } = {}, clientOverride) {
  const client = clientOverride || createClient();
  const safeLimit = Math.max(1, Math.min(30, Number(limit) || 12));
  const requestedSlugs = Array.isArray(cuisines)
    ? cuisines.flatMap((c) => resolveCuisineSlugs(c))
    : [];
  const slugs = [...new Set(requestedSlugs.length > 0 ? requestedSlugs : DEFAULT_FEED_SLUGS)];

  const feed = [];
  const seen = new Set();

  for (const slug of slugs) {
    if (feed.length >= safeLimit) break;
    try {
      const res = await requestJson(client, `/open/v1/cuisines/${encodeURIComponent(slug)}.json`);
      const list = Array.isArray(res?.data?.recipes) ? res.data.recipes : [];
      const remaining = Math.min(3, safeLimit - feed.length);
      const hydrated = await hydrateForkueSlugs(client, list, remaining);
      for (const recipe of hydrated) {
        if (seen.has(recipe.id)) continue;
        seen.add(recipe.id);
        feed.push(recipe);
        if (feed.length >= safeLimit) break;
      }
    } catch {
      // Skip unavailable cuisine slug
    }
  }

  return feed;
}
