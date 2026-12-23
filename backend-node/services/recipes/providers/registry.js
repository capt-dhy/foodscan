import { env } from "../../../config/env.js";

/**
 * Priority coverage targets (25 countries: 15 Africa + 10 International).
 * Used for reporting, planning, and verified coverage tracking only — never to restrict searches.
 */
export const PRIORITY_COUNTRIES = [
  // Africa (15)
  "Nigeria",
  "Ghana",
  "South Africa",
  "Ethiopia",
  "Kenya",
  "Morocco",
  "Egypt",
  "Senegal",
  "Cameroon",
  "Tanzania",
  "Algeria",
  "Tunisia",
  "Uganda",
  "Côte d'Ivoire",
  "Rwanda",
  // International (10)
  "Italy",
  "China",
  "India",
  "Japan",
  "Mexico",
  "Thailand",
  "France",
  "Turkey",
  "South Korea",
  "United States",
];

/**
 * Central provider registry metadata.
 * Adding provider #4..#100 only requires adding an adapter and registering its verified metadata here.
 */
export const PROVIDER_REGISTRY = [
  {
    id: "forkue",
    name: "Forkue Open Kitchen",
    docsUrl: "https://forkue.com/developers/",
    priority: 100, // Primary candidate for African + global structured recipes (free, CC BY 4.0)
    // Verified live against https://forkue.com/open/v1/cuisines.json on 2026-12-23
    supportedCountries: [
      "Nigeria",
      "Ghana",
      "South Africa",
      "Ethiopia",
      "Kenya",
      "Morocco",
      "Egypt",
      "Senegal",
      "Cameroon",
      "Tanzania",
      "Algeria",
      "Tunisia",
      "Uganda",
      "Côte d'Ivoire",
      "Italy",
      "China",
      "India",
      "Japan",
      "Mexico",
      "Thailand",
      "France",
      "Turkey",
      "South Korea",
      "United States",
    ],
    supportedCuisines: [
      "Nigerian",
      "Ghanaian",
      "South African",
      "Ethiopian",
      "Kenyan",
      "Moroccan",
      "Egyptian",
      "Senegalese",
      "Cameroonian",
      "Tanzanian",
      "Algerian",
      "Tunisian",
      "Ugandan",
      "Ivorian",
      "West African",
      "East African",
      "North African",
      "African",
      "Italian",
      "Chinese",
      "Indian",
      "Japanese",
      "Mexican",
      "Thai",
      "French",
      "Turkish",
      "Korean",
      "American",
      "British",
      "Spanish",
      "Lebanese",
      "Asian",
    ],
    verifiedCoverageCounts: {
      Nigeria: 14,
      Ghana: 19,
      "South Africa": 12,
      Ethiopia: 11,
      Kenya: 9,
      Morocco: 19,
      Egypt: 14,
      Senegal: 13,
      Cameroon: 3,
      Tanzania: 3,
      Algeria: 18,
      Tunisia: 8,
      Uganda: 3,
      "Côte d'Ivoire": 3,
      Rwanda: 0,
      Italy: 71,
      China: 69,
      India: 53,
      Japan: 46,
      Mexico: 58,
      Thailand: 41,
      France: 52,
      Turkey: 18,
      "South Korea": 35,
      "United States": 579,
    },
    capabilities: {
      textSearch: true,
      cuisineBrowse: true,
      countryBrowse: true,
      dietFilter: true, // Client-side filter on Forkue's verified `diet` array
      recipeDetails: true,
      feed: true,
      featured: true,
      instructions: true,
      timesAndServings: true,
    },
    auth: {
      required: false,
      type: "none",
      envVar: null,
    },
    limits: {
      requestsPerMinute: null,
      notes: "No API key required; keep concurrency modest and cache responses.",
    },
    pricing: {
      tier: "free",
      commercialUseAllowed: true,
      notes: "Free public open dataset (2,600+ recipes, 171 cuisines).",
    },
    licensing: {
      license: "CC-BY-4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      attributionRequired: true,
      attributionText: "Link each recipe to its Forkue page (recipe.source.url).",
    },
    isEnabled: () => env.forkueEnabled,
    isConfigured: () => true,
  },
  {
    id: "themealdb",
    name: "TheMealDB",
    docsUrl: "https://www.themealdb.com/api.php",
    priority: 80,
    supportedCountries: [
      "Nigeria",
      "Kenya",
      "Morocco",
      "Egypt",
      "Tunisia",
      "Italy",
      "China",
      "India",
      "Japan",
      "Mexico",
      "Thailand",
      "France",
      "Turkey",
      "United States",
    ],
    supportedCuisines: [
      "Nigerian",
      "Ghanaian",
      "Kenyan",
      "Moroccan",
      "Egyptian",
      "Tunisian",
      "African",
      "West African",
      "North African",
      "Italian",
      "Chinese",
      "Indian",
      "Japanese",
      "Mexican",
      "Thai",
      "French",
      "Turkish",
      "American",
      "British",
      "Spanish",
      "Canadian",
      "Greek",
      "Jamaican",
      "Asian",
    ],
    verifiedCoverageCounts: {},
    capabilities: {
      textSearch: true,
      cuisineBrowse: true,
      countryBrowse: true,
      dietFilter: false,
      recipeDetails: true,
      feed: true,
      featured: true,
      instructions: true,
      timesAndServings: false,
    },
    auth: {
      required: true,
      type: "path_key",
      envVar: "THEMEALDB_API_KEY",
    },
    limits: {
      requestsPerMinute: null,
      notes: "Public key '1' is for dev/test; paid Patreon key recommended for production.",
    },
    pricing: {
      tier: "freemium",
      commercialUseAllowed: false,
      notes: "Verify paid Patreon license before commercial public release.",
    },
    licensing: {
      license: "TheMealDB Terms",
      licenseUrl: "https://www.themealdb.com/api.php",
      attributionRequired: true,
      attributionText: "Preserve original source URL when present, otherwise link to TheMealDB.",
    },
    isEnabled: () => env.themealdbEnabled,
    isConfigured: () => Boolean(env.theMealDbApiKey),
  },
  {
    id: "foodashi",
    name: "Foodashi",
    docsUrl: "https://foodashi.com/api-recipe-documentation/",
    priority: 70,
    // Coverage varies by plan (Hobby = fixed 500-recipe sample; paid = full catalogue)
    supportedCountries: [
      "Nigeria",
      "Ghana",
      "South Africa",
      "Ethiopia",
      "Kenya",
      "Morocco",
      "Egypt",
      "Senegal",
      "Cameroon",
      "Tanzania",
      "Algeria",
      "Tunisia",
      "Uganda",
      "Côte d'Ivoire",
      "Rwanda",
      "Italy",
      "China",
      "India",
      "Japan",
      "Mexico",
      "Thailand",
      "France",
      "Turkey",
      "South Korea",
      "United States",
    ],
    supportedCuisines: [
      "African",
      "West African",
      "East African",
      "North African",
      "Nigerian",
      "Ghanaian",
      "Ethiopian",
      "Kenyan",
      "Moroccan",
      "Egyptian",
      "Italian",
      "Chinese",
      "Indian",
      "Japanese",
      "Mexican",
      "Thai",
      "French",
      "Turkish",
      "Korean",
      "American",
      "Asian",
      "Mediterranean",
    ],
    verifiedCoverageCounts: {},
    capabilities: {
      textSearch: true,
      cuisineBrowse: true,
      countryBrowse: true,
      dietFilter: true,
      recipeDetails: true,
      feed: true,
      featured: true,
      instructions: true,
      timesAndServings: true,
    },
    auth: {
      required: true,
      type: "header_api_key",
      envVar: "FOODASHI_API_KEY",
    },
    limits: {
      requestsPerMinute: 30,
      notes: "Hobby plan: 10,000 credits/month, 30 RPM, 500 sample recipes.",
    },
    pricing: {
      tier: "freemium",
      commercialUseAllowed: false,
      notes: "Free Hobby plan is NON-COMMERCIAL only; paid plan required for production commercial use.",
    },
    licensing: {
      license: "Foodashi Terms",
      licenseUrl: "https://foodashi.com/pricing/",
      attributionRequired: true,
      attributionText: "Verify commercial terms & attribution before enabling in production.",
    },
    isEnabled: () => env.foodashiEnabled,
    isConfigured: () => Boolean(env.foodashiApiKey),
  },
];

// Runtime health state (in-memory circuit breaker per provider)
const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_COOLDOWN_MS = 60_000;
const providerHealthMap = new Map();

function getOrCreateHealth(providerId) {
  if (!providerHealthMap.has(providerId)) {
    providerHealthMap.set(providerId, {
      status: "healthy", // "healthy" | "degraded" | "unavailable"
      consecutiveFailures: 0,
      totalRequests: 0,
      totalFailures: 0,
      lastLatencyMs: null,
      lastError: null,
      lastSuccessAt: null,
      lastFailureAt: null,
      cooldownUntil: 0,
    });
  }
  return providerHealthMap.get(providerId);
}

export function recordProviderSuccess(providerId, latencyMs = null) {
  const health = getOrCreateHealth(providerId);
  health.totalRequests += 1;
  health.consecutiveFailures = 0;
  health.status = "healthy";
  health.cooldownUntil = 0;
  health.lastLatencyMs = latencyMs;
  health.lastSuccessAt = new Date().toISOString();
}

export function recordProviderFailure(providerId, errorMessage, latencyMs = null) {
  const health = getOrCreateHealth(providerId);
  health.totalRequests += 1;
  health.totalFailures += 1;
  health.consecutiveFailures += 1;
  health.lastLatencyMs = latencyMs;
  health.lastError = String(errorMessage || "Unknown error").slice(0, 200);
  health.lastFailureAt = new Date().toISOString();

  if (health.consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD) {
    health.status = "unavailable";
    health.cooldownUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
  } else {
    health.status = "degraded";
  }
}

export function isProviderAvailable(providerId, now = Date.now()) {
  const entry = getProviderMetadata(providerId);
  if (!entry || !entry.isEnabled() || !entry.isConfigured()) {
    return false;
  }
  const health = getOrCreateHealth(providerId);
  if (health.cooldownUntil > now) {
    return false;
  }
  return true;
}

export function resetProviderHealth() {
  providerHealthMap.clear();
}

export function getProviderMetadata(providerId) {
  return PROVIDER_REGISTRY.find((entry) => entry.id === providerId) || null;
}

/**
 * Returns sanitized registry metadata safe for public/authenticated API responses and AI prompts.
 * Never exposes API keys or secrets.
 */
export function listProvidersMetadata() {
  return PROVIDER_REGISTRY.map((entry) => {
    const health = getOrCreateHealth(entry.id);
    const enabled = entry.isEnabled();
    const configured = entry.isConfigured();
    return {
      id: entry.id,
      name: entry.name,
      docsUrl: entry.docsUrl,
      priority: entry.priority,
      enabled,
      configured,
      available: enabled && configured && health.cooldownUntil <= Date.now(),
      supportedCountries: entry.supportedCountries,
      supportedCuisines: entry.supportedCuisines,
      verifiedCoverageCounts: entry.verifiedCoverageCounts,
      capabilities: entry.capabilities,
      limits: entry.limits,
      pricing: entry.pricing,
      licensing: entry.licensing,
      health: {
        status: health.status,
        consecutiveFailures: health.consecutiveFailures,
        totalRequests: health.totalRequests,
        totalFailures: health.totalFailures,
        lastLatencyMs: health.lastLatencyMs,
        lastSuccessAt: health.lastSuccessAt,
        lastFailureAt: health.lastFailureAt,
      },
    };
  });
}
