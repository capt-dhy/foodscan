import { createGeminiChatCompletion } from "../ai/gemini.service.js";
import { listProvidersMetadata } from "./providers/registry.js";

const NIGERIAN_DISH_ALIASES = [
  // 15 priority dishes & regional variants
  {
    name: "Tuwo Shinkafa",
    region: "Northern Nigeria",
    aliases: ["tuwo shinkafa", "tuwon shinkafa", "tuwo"],
    patterns: [/\btuwo(?:n)?\s*shinkafa\b/i, /\btuwo\b/i],
  },
  {
    name: "Miyan Kuka",
    region: "Northern Nigeria",
    aliases: ["miyan kuka", "kuka soup", "luru soup"],
    patterns: [/\bmiyan\s*kuka\b/i, /\bkuka\s*soup\b/i, /\bluru\s*soup\b/i],
  },
  {
    name: "Tuwo Masara",
    region: "Northern Nigeria",
    aliases: ["tuwo masara", "tuwon masara", "corn swallow"],
    patterns: [/\btuwo(?:n)?\s*masara\b/i],
  },
  {
    name: "Egusi Soup",
    region: "Pan-Nigerian",
    aliases: ["egusi soup", "egusi", "melon soup", "ofe egusi", "miyan agushi", "agushi"],
    patterns: [/\begusi\b/i, /\bagushi\b/i, /\bmelon\s*soup\b/i, /\bofe\s*egusi\b/i],
  },
  {
    name: "Afang Soup",
    region: "Cross River / Akwa Ibom",
    aliases: ["afang soup", "afang", "okazi soup", "ukazi soup"],
    patterns: [/\bafang\b/i, /\bokazi\s*soup\b/i, /\bukazi\s*soup\b/i],
  },
  {
    name: "Ofe Nsala",
    region: "Igbo / Eastern Nigeria",
    aliases: ["ofe nsala", "nsala soup", "white soup", "afia efere"],
    patterns: [/\bofe\s*nsala\b/i, /\bnsala\b/i, /\bwhite\s*soup\b/i, /\bafia\s*efere\b/i],
  },
  {
    name: "Edikang Ikong",
    region: "Cross River / Akwa Ibom",
    aliases: ["edikang ikong", "edikaikong", "vegetable soup"],
    patterns: [/\bedika(?:ng)?\s*ikong\b/i, /\bedikaikong\b/i],
  },
  {
    name: "Banga Soup",
    region: "Niger Delta / Igbo",
    aliases: ["banga soup", "banga", "ofe akwu", "palm nut soup", "banga stew"],
    patterns: [/\bbanga\b/i, /\bofe\s*akwu\b/i, /\bpalm\s*nut\s*soup\b/i],
  },
  {
    name: "Efo Riro",
    region: "Yoruba / Western Nigeria",
    aliases: ["efo riro", "evo riro", "spinach stew"],
    patterns: [/\be[fv]o\s*riro\b/i],
  },
  {
    name: "Gbegiri",
    region: "Yoruba / Western Nigeria",
    aliases: ["gbegiri", "bean soup", "abula"],
    patterns: [/\bgbegiri\b/i, /\babula\b/i],
  },
  {
    name: "Suya",
    region: "Northern / Pan-Nigerian",
    aliases: ["suya", "beef suya", "chicken suya", "tsire", "balangu", "kilishi"],
    patterns: [/\bsuya\b/i, /\btsire\b/i, /\bbalangu\b/i, /\bkilishi\b/i],
  },
  {
    name: "Moi Moi",
    region: "Pan-Nigerian",
    aliases: ["moi moi", "moin moin", "moyin moyin", "bean pudding"],
    patterns: [/\bmoi[\s-]?moi\b/i, /\bmoin[\s-]?moin\b/i, /\bmoyin[\s-]?moyin\b/i, /\bbean\s*pudding\b/i],
  },
  {
    name: "Akara",
    region: "Pan-Nigerian",
    aliases: ["akara", "kosai", "bean cake", "bean fritters"],
    patterns: [/\bakara\b/i, /\bkosai\b/i, /\bbean\s*cake\b/i, /\bbean\s*fritters?\b/i],
  },
  {
    name: "Pepper Soup",
    region: "Pan-Nigerian",
    aliases: ["pepper soup", "peppersoup", "goat meat pepper soup", "catfish pepper soup", "point and kill"],
    patterns: [/\bpepper\s*soup\b/i, /\bpeppersoup\b/i, /\bpoint\s*and\s*kill\b/i],
  },
  {
    name: "Ukwa",
    region: "Igbo / Eastern Nigeria",
    aliases: ["ukwa", "african breadfruit", "breadfruit porridge"],
    patterns: [/\bukwa\b/i, /\bafrican\s*breadfruit\b/i],
  },
  // Additional popular regional Nigerian dishes
  {
    name: "Jollof Rice",
    region: "Pan-Nigerian",
    aliases: ["jollof rice", "jollof", "party jollof"],
    patterns: [/\bjollof\b/i],
  },
  {
    name: "Asaro",
    region: "Yoruba / Western Nigeria",
    aliases: ["asaro", "yam porridge", "yam pottage"],
    patterns: [/\basaro\b/i, /\byam\s*porridge\b/i, /\byam\s*pottage\b/i],
  },
  {
    name: "Ewa Agoyin",
    region: "Western Nigeria",
    aliases: ["ewa agoyin", "ewa aganyin", "agoyin beans"],
    patterns: [/\bewa\s*agoyin\b/i, /\bewa\s*aganyin\b/i, /\bagoyin\b/i],
  },
  {
    name: "Obe Ata",
    region: "Yoruba / Western Nigeria",
    aliases: ["obe ata", "ata dindin", "ayamase", "ofada stew", "nigerian tomato stew"],
    patterns: [/\bobe\s*ata\b/i, /\bata\s*dindin\b/i, /\bayamase\b/i, /\bofada\b/i],
  },
  {
    name: "Ofe Oha",
    region: "Igbo / Eastern Nigeria",
    aliases: ["ofe oha", "oha soup", "ora soup"],
    patterns: [/\bofe\s*oha\b/i, /\boha\s*soup\b/i, /\bora\s*soup\b/i],
  },
  {
    name: "Ogbono Soup",
    region: "Pan-Nigerian",
    aliases: ["ogbono soup", "ogbono", "apono", "draw soup"],
    patterns: [/\bogbono\b/i, /\bapono\b/i, /\bdraw\s*soup\b/i],
  },
  {
    name: "Miyan Taushe",
    region: "Northern Nigeria",
    aliases: ["miyan taushe", "taushe", "pumpkin soup"],
    patterns: [/\bmiyan\s*taushe\b/i, /\btaushe\b/i],
  },
  {
    name: "Miyan Kubewa",
    region: "Northern Nigeria",
    aliases: ["miyan kubewa", "kubewa", "dried okra soup"],
    patterns: [/\bmiyan\s*kubewa\b/i, /\bkubewa\b/i],
  },
  {
    name: "Masa",
    region: "Northern Nigeria",
    aliases: ["masa", "waina", "rice cakes"],
    patterns: [/\bmasa\b/i, /\bwaina\b/i],
  },
  {
    name: "Dambu Nama",
    region: "Northern Nigeria",
    aliases: ["dambu nama", "shredded meat"],
    patterns: [/\bdambu\s*nama\b/i],
  },
  {
    name: "Nkwobi",
    region: "Igbo / Eastern Nigeria",
    aliases: ["nkwobi", "isi ewu", "abacha", "african salad"],
    patterns: [/\bnkwobi\b/i, /\bisi\s*ewu\b/i, /\babacha\b/i],
  },
  {
    name: "Amala",
    region: "Yoruba / Western Nigeria",
    aliases: ["amala", "ewedu", "elubo", "pounded yam", "boli", "dodo"],
    patterns: [/\bamala\b/i, /\bewedu\b/i, /\belubo\b/i, /\bpounded\s*yam\b/i, /\bboli\b/i, /\bdodo\b/i],
  },
  {
    name: "Fura da Nono",
    region: "Northern Nigeria",
    aliases: ["fura da nono", "fura", "kunu", "zobo"],
    patterns: [/\bfura\s*da\s*nono\b/i, /\bfura\b/i, /\bkunu\b/i, /\bzobo\b/i],
  },
];

const NIGERIAN_INGREDIENTS = [
  { name: "kuka", aliases: ["kuka", "baobab leaf", "luru"], patterns: [/\bkuka\b/i, /\bbaobab\s*leaf\b/i, /\bluru\b/i] },
  { name: "dawadawa", aliases: ["dawadawa", "iru", "daddawa", "locust bean"], patterns: [/\bdaw?adawa\b/i, /\biru\b/i, /\blocust\s*beans?\b/i] },
  { name: "ogili", aliases: ["ogili", "ogiri"], patterns: [/\bogi[lr]i\b/i] },
  { name: "uziza", aliases: ["uziza", "uziza leaf", "uziza seed"], patterns: [/\buziza\b/i] },
  { name: "utazi", aliases: ["utazi", "utazi leaf"], patterns: [/\butazi\b/i] },
  { name: "scent leaf", aliases: ["scent leaf", "efirin", "nchuanwu", "daidoya"], patterns: [/\bscent\s*leaf\b/i, /\befirin\b/i, /\bnchuanwu\b/i, /\bdaidoya\b/i] },
  { name: "ugu", aliases: ["ugu", "ugwu", "fluted pumpkin leaf"], patterns: [/\bugw?u\b/i, /\bfluted\s*pumpkin\b/i] },
  { name: "afang leaf", aliases: ["afang leaf", "okazi leaf", "ukazi leaf"], patterns: [/\b(?:okazi|ukazi|afang)\s*lea(?:f|ves)\b/i] },
  { name: "stockfish", aliases: ["stockfish", "okporoko", "panla"], patterns: [/\bstockfish\b/i, /\bokporoko\b/i, /\bpanla\b/i] },
  { name: "crayfish", aliases: ["crayfish", "ground crayfish"], patterns: [/\bcrayfish\b/i] },
  { name: "palm oil", aliases: ["palm oil", "red palm oil", "banga oil"], patterns: [/\bpalm\s*oil\b/i] },
  { name: "egusi", aliases: ["egusi", "melon seed", "agushi"], patterns: [/\begusi\b/i, /\bagushi\b/i, /\bmelon\s*seeds?\b/i] },
  { name: "ogbono", aliases: ["ogbono", "wild mango seed"], patterns: [/\bogbono\b/i, /\bwild\s*mango\s*seeds?\b/i] },
  { name: "yam flour", aliases: ["yam flour", "elubo"], patterns: [/\byam\s*flour\b/i, /\belubo\b/i] },
  { name: "garri", aliases: ["garri", "gari", "eba"], patterns: [/\bgarr?i\b/i, /\beba\b/i] },
  { name: "yaji", aliases: ["yaji", "suya spice", "suya pepper"], patterns: [/\byaji\b/i, /\bsuya\s*(?:spice|pepper)\b/i] },
];

const NIGERIAN_PATTERNS = [
  /\bnigerian?\b/i,
  /\bpeppered\b/i,
  ...NIGERIAN_DISH_ALIASES.flatMap((entry) => entry.patterns),
  ...NIGERIAN_INGREDIENTS.flatMap((entry) => entry.patterns),
];

const KNOWN_COUNTRIES = [
  { country: "Nigeria", cuisine: "Nigerian", patterns: NIGERIAN_PATTERNS },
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

  const matchedDishes = [];
  const matchedIngredients = [];
  const aliasesSet = new Set();

  for (const dish of NIGERIAN_DISH_ALIASES) {
    if (dish.patterns.some((pattern) => pattern.test(combined))) {
      matchedDishes.push(dish.name);
      for (const alias of dish.aliases) aliasesSet.add(alias);
    }
  }

  for (const ingredient of NIGERIAN_INGREDIENTS) {
    if (ingredient.patterns.some((pattern) => pattern.test(combined))) {
      matchedIngredients.push(ingredient.name);
      for (const alias of ingredient.aliases) aliasesSet.add(alias);
    }
  }

  // Strip filler phrases from natural-language queries so provider search receives crisp keywords
  let cleanQuery = rawQuery;
  if (rawQuery.split(/\s+/).length >= 4) {
    cleanQuery = rawQuery
      .replace(/\b(find|show|give|me|some|traditional|authentic|best|easy|quick|healthy|recipes?|meals?|dishes?|food|made|with|for|from)\b/gi, " ")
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
    matchedDishes,
    matchedIngredients,
    aliases: [...aliasesSet],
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
