import test from "node:test";
import assert from "node:assert/strict";
import { getMealsByArea, getMealsByCategory, getRecipeFeed } from "../services/recipes/providers/themealdb.provider.js";

function meal(id, area = "Nigerian", category = "Chicken") {
  return {
    idMeal: String(id), strMeal: `Meal ${id}`, strArea: area,
    strCategory: category, strMealThumb: `https://example.com/${id}.jpg`,
    strInstructions: "Cook the meal.", strSource: "https://example.com/source"
  };
}

function providerClient({ areas = {}, categories = {}, searches = {} } = {}) {
  const calls = [];
  return {
    calls,
    async get(path, { params }) {
      calls.push({ path, params });
      if (path === "/filter.php" && params.a) {
        return { data: { meals: areas[params.a] || null } };
      }
      if (path === "/filter.php" && params.c) {
        return { data: { meals: categories[params.c] || null } };
      }
      if (path === "/search.php") return { data: { meals: searches[params.s] || null } };
      if (path === "/lookup.php") return { data: { meals: [meal(params.i)] } };
      throw new Error(`Unexpected provider path: ${path}`);
    }
  };
}

test("getMealsByArea hydrates recipes and supports West African aliases", async () => {
  const client = providerClient({ areas: { Nigerian: [{ idMeal: "52772" }] } });
  const recipes = await getMealsByArea("West African", 1, client);
  assert.equal(recipes.length, 1);
  assert.equal(recipes[0].id, "themealdb:52772");
  assert.ok(client.calls.some(({ params }) => params.a === "Nigerian"));
  assert.ok(client.calls.some(({ path }) => path === "/lookup.php"));
});

test("getMealsByArea falls back to search when area filters have no matches", async () => {
  const client = providerClient({ searches: { "Unknown Area": [meal("1", "Unknown Area")] } });
  const recipes = await getMealsByArea("Unknown Area", 2, client);
  assert.equal(recipes.length, 1);
  assert.ok(client.calls.some(({ path, params }) => path === "/search.php" && params.s === "Unknown Area"));
});

test("getMealsByCategory hydrates normalized recipe details", async () => {
  const client = providerClient({ categories: { Dessert: [{ idMeal: "2" }] } });
  const recipes = await getMealsByCategory("Dessert", 1, client);
  assert.equal(recipes[0].title, "Meal 2");
  assert.equal(recipes[0].category, "Chicken");
});

test("getRecipeFeed prioritizes requested cuisines and deduplicates recipe IDs", async () => {
  const client = providerClient({
    areas: {
      Nigerian: [{ idMeal: "1" }, { idMeal: "1" }],
      Italian: [{ idMeal: "2" }]
    }
  });
  const recipes = await getRecipeFeed({ cuisines: ["Nigerian", "Italian"], limit: 2 }, client);
  assert.deepEqual(recipes.map((recipe) => recipe.id), ["themealdb:1", "themealdb:2"]);
  assert.equal(recipes.length, 2);
});
