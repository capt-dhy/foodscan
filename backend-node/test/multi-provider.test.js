import assert from "node:assert/strict";
import test from "node:test";
import {
  listProvidersMetadata,
  PRIORITY_COUNTRIES,
  recordProviderFailure,
  recordProviderSuccess,
  resetProviderHealth,
  isProviderAvailable,
} from "../services/recipes/providers/registry.js";
import {
  resolveProviderIdFromRecipeId,
} from "../services/recipes/providers/index.js";
import {
  normalizeForkueCard,
  parseMethodFromMarkdown,
} from "../services/recipes/providers/forkue.provider.js";
import {
  normalizeFoodashiRecipe,
} from "../services/recipes/providers/foodashi.provider.js";
import {
  buildSearchIntent,
} from "../services/recipes/intent.service.js";
import {
  selectProviders,
} from "../services/recipes/selection.service.js";
import {
  aggregateSearch,
  clearAggregationCache,
  deduplicateAndRank,
} from "../services/recipes/aggregation.service.js";

test("registry lists the 3 MVP providers without leaking secrets", () => {
  const providers = listProvidersMetadata();
  const ids = providers.map((p) => p.id);
  assert.deepEqual(ids.sort(), ["foodashi", "forkue", "themealdb"]);
  assert.equal(PRIORITY_COUNTRIES.length, 25);

  for (const p of providers) {
    assert.ok(p.name);
    assert.ok(p.licensing);
    assert.ok(p.capabilities);
    assert.equal("apiKey" in p, false);
    assert.equal("secret" in p, false);
  }
});

test("circuit breaker marks provider unavailable after 3 consecutive failures", () => {
  resetProviderHealth();
  recordProviderFailure("forkue", "timeout 1", 1000);
  recordProviderFailure("forkue", "timeout 2", 1000);
  assert.equal(isProviderAvailable("forkue"), true);

  recordProviderFailure("forkue", "timeout 3", 1000);
  assert.equal(isProviderAvailable("forkue"), false);

  recordProviderSuccess("forkue", 120);
  assert.equal(isProviderAvailable("forkue"), true);
  resetProviderHealth();
});

test("resolveProviderIdFromRecipeId routes all 3 providers and rejects unknown prefixes", () => {
  assert.equal(resolveProviderIdFromRecipeId("forkue:nigerian-jollof-rice"), "forkue");
  assert.equal(resolveProviderIdFromRecipeId("themealdb:52772"), "themealdb");
  assert.equal(resolveProviderIdFromRecipeId("foodashi:abc123"), "foodashi");
  assert.equal(resolveProviderIdFromRecipeId("unknown:123"), null);
  assert.equal(resolveProviderIdFromRecipeId("52772"), null);
});

test("normalizeForkueCard preserves attribution, times, servings, diet, and markdown steps", () => {
  const md = [
    "# Nigerian Jollof Rice",
    "## Ingredients",
    "- 2 cups rice",
    "## Method",
    "1. Blend tomatoes and peppers.",
    "2. Cook sauce until thick.",
    "3. Add rice and steam covered.",
    "## Tips",
    "- Rest before fluffing.",
  ].join("\n");

  const instructions = parseMethodFromMarkdown(md);
  assert.deepEqual(instructions, [
    "Blend tomatoes and peppers.",
    "Cook sauce until thick.",
    "Add rice and steam covered.",
  ]);

  const normalized = normalizeForkueCard(
    {
      id: "nigerian-jollof-rice",
      name: "Nigerian Jollof Rice",
      url: "https://forkue.com/recipe/nigerian-jollof-rice/",
      description: "Smoky party jollof rice.",
      cuisine: "Nigerian",
      course: "Dinner",
      minutes: { prep: 20, cook: 65, total: 85 },
      servings: 6,
      diet: ["vegan", "vegetarian", "gluten-free"],
      license: "CC-BY-4.0",
      attribution: "Nigerian Jollof Rice by Forkue",
      image: { url: "https://forkue.com/photos/jollof.webp" },
      measures: [{ a: 2, u: "cups", n: "parboiled rice", p: "rinsed" }],
    },
    instructions
  );

  assert.equal(normalized.id, "forkue:nigerian-jollof-rice");
  assert.equal(normalized.provider, "forkue");
  assert.equal(normalized.cuisine, "Nigerian");
  assert.equal(normalized.preparationTime, 20);
  assert.equal(normalized.cookingTime, 65);
  assert.equal(normalized.totalTime, 85);
  assert.equal(normalized.servings, 6);
  assert.equal(normalized.source.name, "Forkue");
  assert.equal(normalized.source.url, "https://forkue.com/recipe/nigerian-jollof-rice/");
  assert.deepEqual(normalized.ingredients, [{ name: "parboiled rice, rinsed", quantity: "2 cups" }]);
  assert.equal(normalized.instructions.length, 3);
  assert.equal(normalized.providerInfo.attributionRequired, true);
});

test("normalizeFoodashiRecipe handles nullable fields without fabricating times or servings", () => {
  const normalized = normalizeFoodashiRecipe({
    id: 42,
    title: "Egusi Soup",
    cuisine: "Nigerian",
    country: "Nigeria",
    image_url: "https://cdn.foodashi.com/egusi.jpg",
    ingredients: [{ name: "Melon seeds", quantity: 2, unit: "cups" }],
    steps: [{ instruction: "Grind melon seeds." }],
  });

  assert.equal(normalized.id, "foodashi:42");
  assert.equal(normalized.provider, "foodashi");
  assert.equal(normalized.country, "Nigeria");
  assert.equal(normalized.preparationTime, null);
  assert.equal(normalized.cookingTime, null);
  assert.equal(normalized.totalTime, null);
  assert.equal(normalized.servings, null);
  assert.deepEqual(normalized.ingredients, [{ name: "Melon seeds", quantity: "2 cups" }]);
  assert.deepEqual(normalized.instructions, ["Grind melon seeds."]);
});

test("buildSearchIntent extracts country, cuisine, and dietary preference deterministically", () => {
  const intent = buildSearchIntent({ query: "Find traditional Nigerian vegetarian meals." });
  assert.equal(intent.country, "Nigeria");
  assert.equal(intent.cuisine, "Nigerian");
  assert.equal(intent.dietaryPreference, "vegetarian");
  assert.equal(intent.aiEnhanced, false);
});

test("buildSearchIntent recognizes Nigerian local dishes, aliases, and ingredients", () => {
  const kukaIntent = buildSearchIntent({ query: "Find me traditional Nigerian dishes made with kuka" });
  assert.equal(kukaIntent.country, "Nigeria");
  assert.equal(kukaIntent.cuisine, "Nigerian");
  assert.ok(kukaIntent.matchedIngredients.includes("kuka"));
  assert.ok(kukaIntent.aliases.includes("baobab leaf"));

  const tuwoIntent = buildSearchIntent({ query: "Tuwo Shinkafa with Miyan Kuka" });
  assert.equal(tuwoIntent.country, "Nigeria");
  assert.ok(tuwoIntent.matchedDishes.includes("Tuwo Shinkafa"));
  assert.ok(tuwoIntent.matchedDishes.includes("Miyan Kuka"));

  const aliasCases = [
    { query: "Tuwo Masara", expected: "Tuwo Masara" },
    { query: "Afang soup", expected: "Afang Soup" },
    { query: "white soup", expected: "Ofe Nsala" },
    { query: "Edikaikong", expected: "Edikang Ikong" },
    { query: "Gbegiri and abula", expected: "Gbegiri" },
    { query: "Ukwa porridge", expected: "Ukwa" },
    { query: "moin moin", expected: "Moi Moi" },
    { query: "kosai", expected: "Akara" },
  ];

  for (const { query, expected } of aliasCases) {
    const res = buildSearchIntent({ query });
    assert.equal(res.country, "Nigeria", `Expected Nigeria for "${query}"`);
    assert.ok(res.matchedDishes.includes(expected), `Expected ${expected} for "${query}"`);
  }
});

test("selectProviders prioritizes verified coverage and skips unavailable providers", () => {
  const intent = buildSearchIntent({ query: "Find traditional Nigerian vegetarian meals." });
  const selection = selectProviders(intent, {
    availableChecker: (id) => id === "forkue" || id === "themealdb",
  });

  assert.equal(selection.primary[0].id, "forkue");
  assert.equal(selection.all.some((p) => p.id === "foodashi"), false);
});

test("deduplicateAndRank keeps the most complete record across providers", () => {
  const incomplete = {
    id: "themealdb:1",
    title: "Nigerian Jollof Rice",
    cuisine: "Nigerian",
    imageUrl: "https://example.com/1.jpg",
    provider: "themealdb",
    ingredients: [],
    instructions: [],
  };
  const complete = {
    id: "forkue:nigerian-jollof-rice",
    title: "Nigerian Jollof Rice",
    cuisine: "Nigerian",
    description: "Classic smoky rice.",
    imageUrl: "https://example.com/2.jpg",
    preparationTime: 20,
    cookingTime: 60,
    totalTime: 80,
    servings: 6,
    ingredients: [{ name: "Rice", quantity: "2 cups" }],
    instructions: ["Cook the sauce.", "Steam the rice."],
    source: { name: "Forkue", url: "https://forkue.com/recipe/nigerian-jollof-rice/" },
    provider: "forkue",
  };

  const ranked = deduplicateAndRank([incomplete, complete], {
    query: "jollof rice",
    cuisine: "Nigerian",
  });

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].id, "forkue:nigerian-jollof-rice");
});

test("aggregateSearch isolates provider failures, triggers fallback, and caches results", async () => {
  resetProviderHealth();
  clearAggregationCache();

  let fallbackCalled = false;
  const fakeAdapters = {
    forkue: {
      searchRecipes: async () => {
        throw new Error("Simulated Forkue outage");
      },
    },
    themealdb: {
      searchRecipes: async () => {
        fallbackCalled = true;
        return [
          {
            id: "themealdb:99",
            title: "Egusi Soup",
            cuisine: "Nigerian",
            imageUrl: "https://www.themealdb.com/images/egusi.jpg",
            ingredients: [{ name: "Egusi", quantity: "2 cups" }],
            instructions: ["Simmer egusi with palm oil."],
            source: { name: "TheMealDB", url: "https://www.themealdb.com/meal/99" },
            provider: "themealdb",
          },
        ];
      },
    },
  };

  const intent = buildSearchIntent({ query: "egusi", cuisine: "Nigerian" });
  const selection = {
    primary: [{ id: "forkue", name: "Forkue" }],
    fallback: [{ id: "themealdb", name: "TheMealDB" }],
  };

  const first = await aggregateSearch({
    intent,
    selection,
    minResultsBeforeFallback: 1,
    adapterLookup: (id) => fakeAdapters[id],
  });

  assert.equal(fallbackCalled, true);
  assert.equal(first.total, 1);
  assert.equal(first.recipes[0].id, "themealdb:99");
  assert.equal(first.providers.find((p) => p.id === "forkue").ok, false);
  assert.equal(first.providers.find((p) => p.id === "themealdb").ok, true);
  assert.equal(first.cacheHit, false);

  const second = await aggregateSearch({
    intent,
    selection,
    minResultsBeforeFallback: 1,
    adapterLookup: (id) => fakeAdapters[id],
  });
  assert.equal(second.cacheHit, true);
  assert.equal(second.total, 1);

  resetProviderHealth();
  clearAggregationCache();
});
