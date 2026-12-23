import {
  isProviderAvailable,
  listProvidersMetadata,
} from "./providers/registry.js";

function matchesAny(list, value) {
  if (!value || !Array.isArray(list) || list.length === 0) return false;
  const target = String(value).trim().toLowerCase();
  return list.some((item) => {
    const candidate = String(item).trim().toLowerCase();
    return candidate === target || candidate.includes(target) || target.includes(candidate);
  });
}

/**
 * Deterministic Provider Selection Engine.
 * Evaluates verified registry metadata (country/cuisine coverage, capabilities, dietary support,
 * health/availability, AI preference hint, and priority).
 * Never queries unavailable providers and partitions candidates into primary vs fallback tiers.
 */
export function selectProviders(intent = {}, options = {}) {
  const {
    capability = "textSearch",
    maxPrimary = 3,
    availableChecker = isProviderAvailable,
    providersList = listProvidersMetadata(),
  } = options;

  const country = intent.country || null;
  const cuisine = intent.cuisine || null;
  const diet = intent.dietaryPreference || null;
  const preferredIds = Array.isArray(intent.preferredProviderIds)
    ? intent.preferredProviderIds
    : [];

  const scored = [];

  for (const provider of providersList) {
    if (!availableChecker(provider.id)) continue;
    if (capability && !provider.capabilities?.[capability]) continue;

    let score = Number(provider.priority) || 0;
    const reasons = [];

    if (country && matchesAny(provider.supportedCountries, country)) {
      score += 45;
      reasons.push(`supports_country:${country}`);
    }
    if (cuisine && matchesAny(provider.supportedCuisines, cuisine)) {
      score += 35;
      reasons.push(`supports_cuisine:${cuisine}`);
    }
    if (country && provider.verifiedCoverageCounts?.[country] > 0) {
      score += Math.min(20, provider.verifiedCoverageCounts[country]);
      reasons.push(`verified_count:${provider.verifiedCoverageCounts[country]}`);
    }
    if (diet && provider.capabilities?.dietFilter) {
      score += 25;
      reasons.push(`supports_diet:${diet}`);
    }
    if (provider.capabilities?.instructions) {
      score += 10;
    }
    if (provider.capabilities?.timesAndServings) {
      score += 5;
    }
    if (preferredIds.includes(provider.id)) {
      score += 15;
      reasons.push("ai_preferred");
    }
    if (provider.health?.status === "degraded") {
      score -= 20;
      reasons.push("health_degraded");
    }

    scored.push({
      id: provider.id,
      name: provider.name,
      score,
      reasons,
      provider,
    });
  }

  scored.sort((a, b) => b.score - a.score);

  return {
    primary: scored.slice(0, maxPrimary),
    fallback: scored.slice(maxPrimary),
    all: scored,
  };
}
