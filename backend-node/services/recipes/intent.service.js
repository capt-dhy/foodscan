import { createGeminiChatCompletion } from "../ai/gemini.service.js";
import { listProvidersMetadata } from "./providers/registry.js";

const KNOWN_COUNTRIES = [
  { country: "Nigeria", cuisine: "Nigerian", patterns: [/\bnigerian?\b/i, /\bjollof\b/i, /\begusi\b/i, /\bsuya\b/i, /\bmoin\s*moin\b/i, /\bmoi\s*moi\b/i, /\be[fv]o\s*riro\b/i, /\bpeppered\b/i, /\bakara\b/i, /\bofada\b/i, /\bpeppersoup\b/i, /\bpepper\s*soup\b/i, /\bamala\b/i, /\bewedu\b/i, /\bogbono\b/i, /\bbanga\b/i, /\bkilishi\b/i, /\bboli\b/i, /\bpounded\s*yam\b/i] },
  { country: "Ghana", cuisine: "Ghanaian", patterns: [/\bghana(?:ian)?\b/i, /\bwaakye\b/i, /\bbanku\b/i, /\bkelewele\b/i, /\bkontomire\b/i, /\bred\s*red\b/i, /\bfufu\b/i] },
  { country: "South Africa", cuisine: "South African", patterns: [/\bsouth\s*african?\b/i, /\bbobotie\b/i, /\bbiltong\b/i, /\bchakalaka\b/i, /\bbunny\s*chow\b/i, /\bboerewors\b/i] },
  { country: "Ethiopia", cuisine: "Ethiopian", patterns: [/\bethiopian?\b/i, /\bdoro\s*wat\b/i, /\binjera\b/i, /\bkitfo\b/i, /\bshiro\b/i] },
  { country: "Kenya", cuisine: "Kenyan", patterns: [/\bkenyan?\b/i, /\bugali\b/i, /\bnyama\s*choma\b/i, /\bgitheri\b/i, /\bsukuma\s*wiki\b/i, /\bmandazi\b/i] },
  { country: "Morocco", cuisine: "Moroccan", patterns: [/\bmoroccan?\b/i, /\btagine\b/i, /\bcouscous\b/i, /\bharira\b/i, /\bshakshuka\b/i] },
  { country: "Egypt", cuisine: "Egyptian", patterns: [/\begyptian?\b/i, /\bkoshari\b/i, /\bful\s*medames\b/i, /\bmolokhia\b/i] },
  { country: "Senegal", cuisine: "Senegalese", patterns: [/\bsenegal(?:ese)?\b/i, /\bthieboudienne\b/i, /\byassa\b/i, /\bmafe\b/i] },
  { country: "Cameroon", cuisine: "Cameroonian", patterns: [/\bcameroon(?:ian)?\b/i, /\bndol[eé]\b/i, /\beru\b/i, /\bkoki\b/i] },
  { country: "Tanzania", cuisine: "Tanzanian", patterns: [/\btanzanian?\b/i, /\bzanzibar\b/i] },
  { country: "Algeria", cuisine: "Algerian", patterns: [/\balgerian?\b/i] },
  { country: "Tunisia", cuisine: "Tunisian", patterns: [/\btunisian?\b/i, /\bbrik\b/i, /\blablabi\b/i] },
  { country: "Uganda", cuisine: "Ugandan", patterns: [/\bugandan?\b/i, /\bluwombo\b/i, /\bmatoke\b/i] },
  { country: "Côte d'Ivoire", cuisine: "Ivorian", patterns: [/\bivorian?\b/i, /\bc[oô]te\s*d['’]ivoire\b/i, /\bivory\s*coast\b/i, /\batti[eé]k[eé]\b/i] },
  { country: "Rwanda", cuisine: "Rwandan", patterns: [/\brwandan?\b/i] },
  { country: "Italy", cuisine: "Italian", patterns: [/\bitalian?\b/i, /\bpasta\b/i, /\brisotto\b/i, /\blasagna\b/i, /\bpizza\b/i, /\btiramisu\b/i] },
  { country: "China", cuisine: "Chinese", patterns: [/\bchinese\b/i, /\bchina\b/i, /\bdumplings?\b/i, /\bchow\s*mein\b/i, /\bkung\s*pao\b/i] },
  { country: "India", cuisine: "Indian", patterns: [/\bindian?\b/i, /\bmasala\b/i, /\bbiryani\b/i, /\btikka\b/i, /\bdal\b/i, /\bsamosa\b/i, /\bpaneer\b/i] },
  { country: "Japan", cuisine: "Japanese", patterns: [/\bjapanese\b/i, /\bjapan\b/i, /\bramen\b/i, /\bsushi\b/i, /\bteriyaki\b/i, /\bkatsu\b/i, /\bmiso\b/i] },
  { country: "Mexico", cuisine: "Mexican", patterns: [/\bmexican?\b/i, /\btacos?\b/i, /\bburritos?\b/i, /\benchiladas?\b/i, /\bguacamole\b/i, /\bquesadilla\b/i] },
  { country: "Thailand", cuisine: "Thai", patterns: [/\bthai(?:land)?\b/i, /\bpad\s*thai\b/i, /\btom\s*yum\b/i] },
  { country: "France", cuisine: "French", patterns: [/\bfrench\b/i, /\bfrance\b/i, /\bratatouille\b/i, /\bcroissant\b/i, /\bbouillabaisse\b/i] },
  { country: "Turkey", cuisine: "Turkish", patterns: [/\bturkish\b/i, /\bturkey\b/i, /\bkebab\b/i, /\bbaklava\b/i, /\bmenemen\b/i] },
  { country: "South Korea", cuisine: "Korean", patterns: [/\bkorean?\b/i, /\bbibimbap\b/i, /\bkimchi\b/i, /\bbulgogi\b/i] },
  { country: "United States", cuisine: "American", patterns: [/\bamerican?\b/i, /\bunited\s*states\b/i, /\bburger\b/i, /\bmac\s*and\s*cheese\b/i, /\bpancakes?\b/i] },
];

const DIETARY_PATTERNS = [
  { diet: "vegetarian", pattern: /\bvegetarian\b/i },
  { diet: "vegan", pattern: /\bvegan\b/i },
  { diet: "gluten-free", pattern: /\bgluten[-\s]?free\b/i },
  { diet: "dairy-free", pattern: /\bdairy[-\s]?free\b/i },
  { diet: "halal", pattern: /\bhalal\b/i },
  { diet: "keto", pattern: /\bketo\b/i },
  { diet: "nut-free", pattern: /\bnut[-\s]?free\b/i },
];

/**
 * Deterministic, zero-latency structured search intent builder.
 * Always runs locally so provider selection never fails if AI is unavailable.
 */
export function buildSearchIntent({ query = "", cuisine = "", country = "", diet = "", searchType = "search" } = {}) {
  const rawQuery = String(query || "").trim();
  const explicitCuisine = String(cuisine || "").trim();
  const explicitCountry = String(country || "").trim();
  const explicitDiet = String(diet || "").trim().toLowerCase();

  let detectedCountry = explicitCountry || null;
  let detectedCuisine = explicitCuisine || null;
  let detectedDiet = explicitDiet || null;

  const combined = [rawQuery, explicitCuisine, explicitCountry].filter(Boolean).join(" ");

  for (const item of KNOWN_COUNTRIES) {
    if (item.patterns.some((pattern) => pattern.test(combined))) {
      if (!detectedCountry) detectedCountry = item.country;
      if (!detectedCuisine) detectedCuisine = item.cuisine;
      break;
    }
  }

  if (!detectedDiet) {
    for (const item of DIETARY_PATTERNS) {
      if (item.pattern.test(rawQuery)) {
        detectedDiet = item.diet;
        break;
      }
    }
  }

  // Strip filler phrases from natural-language queries so provider search receives crisp keywords
  let cleanQuery = rawQuery;
  if (rawQuery.split(/\s+/).length >= 4) {
    cleanQuery = rawQuery
      .replace(/\b(find|show|give|me|some|traditional|authentic|best|easy|quick|healthy|recipes?|meals?|dishes?|food|for|from)\b/gi, " ")
      .replace(/\b(vegetarian|vegan|gluten[-\s]?free|dairy[-\s]?free|halal|keto|nut[-\s]?free)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  return {
    query: cleanQuery || rawQuery,
    originalQuery: rawQuery,
    country: detectedCountry,
    cuisine: detectedCuisine,
    dietaryPreference: detectedDiet,
    searchType,
    aiEnhanced: false,
    preferredProviderIds: [],
  };
}

/**
 * Optional AI-assisted search planning layer.
 * Strictly constrains provider recommendations to verified registry IDs and falls back cleanly.
 */
export async function planSearchIntentWithAI(input = {}, { useAI = false } = {}) {
  const baseIntent = buildSearchIntent(input);
  if (!useAI || !baseIntent.originalQuery) {
    return baseIntent;
  }

  const verifiedProviders = listProvidersMetadata()
    .filter((p) => p.available)
    .map((p) => ({
      id: p.id,
      name: p.name,
      supportedCountries: p.supportedCountries,
      supportedCuisines: p.supportedCuisines,
      capabilities: p.capabilities,
    }));

  if (verifiedProviders.length === 0) {
    return baseIntent;
  }

  const allowedIds = new Set(verifiedProviders.map((p) => p.id));

  try {
    const raw = await createGeminiChatCompletion({
      maxTokens: 250,
      messages: [
        {
          role: "system",
          content: [
            "You are a recipe search intent planner.",
            "Extract country, cuisine, dietaryPreference, and concise searchQuery from the user's request.",
            "Select preferredProviderIds ONLY from the provided verified registry list.",
            "Never invent provider IDs, capabilities, or recipes.",
            "Return valid JSON only: { searchQuery, country, cuisine, dietaryPreference, preferredProviderIds }.",
          ].join(" "),
        },
        {
          role: "user",
          content: JSON.stringify({
            request: baseIntent.originalQuery,
            verifiedProviders,
          }),
        },
      ],
    });

    const parsed = JSON.parse(raw);
    const preferredProviderIds = Array.isArray(parsed?.preferredProviderIds)
      ? parsed.preferredProviderIds.filter((id) => typeof id === "string" && allowedIds.has(id))
      : [];

    return {
      ...baseIntent,
      query: typeof parsed?.searchQuery === "string" && parsed.searchQuery.trim()
        ? parsed.searchQuery.trim()
        : baseIntent.query,
      country: typeof parsed?.country === "string" && parsed.country.trim()
        ? parsed.country.trim()
        : baseIntent.country,
      cuisine: typeof parsed?.cuisine === "string" && parsed.cuisine.trim()
        ? parsed.cuisine.trim()
        : baseIntent.cuisine,
      dietaryPreference: typeof parsed?.dietaryPreference === "string" && parsed.dietaryPreference.trim()
        ? parsed.dietaryPreference.trim().toLowerCase()
        : baseIntent.dietaryPreference,
      preferredProviderIds,
      aiEnhanced: true,
    };
  } catch {
    return baseIntent;
  }
}
