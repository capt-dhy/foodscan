import test from "node:test";
import assert from "node:assert/strict";

import { normalizeDishRecognition } from "../services/ai/foodRecognition.service.js";
import { parseRecognitionJson } from "../services/ai/foodRecognition.service.js";
import {
  normalizeMeal,
  searchRecipes,
  getRandomRecipe,
  getRecipe
} from "../services/recipes/providers/themealdb.provider.js";
import { recipeSearchSchema } from "../modules/recipes/recipes.validator.js";
import * as recipesService from "../modules/recipes/recipes.service.js";
import { shouldSearchForRecipes } from "../modules/recipes/recipes.service.js";
import { extractGeminiTextContent } from "../services/ai/gemini.service.js";
import { discoverRecipes as discoverRecipesController } from "../modules/recipes/recipes.controller.js";

test("normalizes a valid dish recognition result", () => {
  const result = normalizeDishRecognition({
    dishName: "Nigerian Jollof Rice",
    normalizedName: "jollof rice",
    cuisine: "West African",
    confidence: 0.94,
    alternatives: ["Ghanaian Jollof Rice"]
  });

  assert.equal(result.success, true);
  assert.equal(result.data.normalizedName, "jollof rice");
});

test("rejects a dish result without a confidence score", () => {
  const result = normalizeDishRecognition({
    dishName: "Jollof Rice",
    normalizedName: "jollof rice",
    cuisine: null,
    alternatives: []
  });

  assert.equal(result.success, false);
});

test("normalizes TheMealDB recipe data and preserves source attribution", () => {
  const recipe = normalizeMeal({
    idMeal: "52772",
    strMeal: "Jollof Rice",
    strTags: "Rice,Dinner",
    strArea: "Nigerian",
    strMealThumb: "https://example.com/jollof.jpg",
    strIngredient1: "Long grain rice",
    strMeasure1: "2 cups",
    strIngredient2: "",
    strMeasure2: "",
    strInstructions: "Prepare the pepper mixture.\nCook the rice.",
    strSource: "https://example.com/source"
  });

  assert.equal(recipe.id, "themealdb:52772");
  assert.equal(recipe.ingredients[0].name, "Long grain rice");
  assert.equal(recipe.ingredients[0].quantity, "2 cups");
  assert.equal(recipe.imageUrl, "https://example.com/jollof.jpg");
  assert.deepEqual(recipe.instructions, [
    "Prepare the pepper mixture.",
    "Cook the rice."
  ]);
  assert.equal(recipe.source.name, "Original Recipe Source");
});

test("malformed recognition JSON is rejected safely", () => {
  assert.throws(
    () => parseRecognitionJson("not json"),
    (error) => error.statusCode === 502
  );
});

test("recognition JSON can include a JSON code fence", () => {
  const result = parseRecognitionJson(
    '```json\n{"dishName":"Jollof Rice"}\n```'
  );
  assert.equal(result.dishName, "Jollof Rice");
});

test("provider normalizes missing and invalid optional fields", () => {
  const recipe = normalizeMeal({
    idMeal: "123",
    strMeal: "Soup",
    strMealThumb: "javascript:alert(1)",
    strInstructions: null,
    strIngredient1: "Salt",
    strMeasure1: ""
  });

  assert.equal(recipe.imageUrl, null);
  assert.equal(recipe.ingredients[0].quantity, null);
  assert.deepEqual(recipe.instructions, []);
  assert.equal(recipe.source.name, "TheMealDB");
});

test("low-confidence dish identification does not trigger recipe search", () => {
  assert.equal(shouldSearchForRecipes({
    dishName: "Rice",
    normalizedName: "rice",
    confidence: 0.45
  }), false);

  assert.equal(shouldSearchForRecipes({
    dishName: "Unclear",
    normalizedName: "unclear",
    confidence: 0.2
  }), false);

  assert.equal(shouldSearchForRecipes({
    dishName: "Nigerian Jollof Rice",
    normalizedName: "jollof rice",
    confidence: 0.94
  }), true);
});

test("provider search returns no results for an empty provider response", async () => {
  const client = {
    get: async () => ({ data: { meals: null } })
  };

  const recipes = await searchRecipes("unknown dish", null, client);
  assert.deepEqual(recipes, []);
});

test("cuisine browsing fetches meals from matching provider areas", async () => {
  const client = {
    get: async (path, options) => {
      if (path === "/list.php") {
        return {
          data: {
            meals: [
              { strArea: "Nigerian" },
              { strArea: "Ghanaian" },
              { strArea: "Moroccan" }
            ]
          }
        };
      }

      const mealsByArea = {
        Nigerian: [{ idMeal: "1", strMeal: "Jollof", strMealThumb: "https://example.com/jollof.jpg" }],
        Ghanaian: [{ idMeal: "2", strMeal: "Waakye" }],
        Moroccan: [{ idMeal: "3", strMeal: "Tagine" }]
      };
      return { data: { meals: mealsByArea[options.params.a] } };
    }
  };

  const recipes = await searchRecipes("", "West African", client);
  assert.deepEqual(recipes.map((recipe) => recipe.id), [
    "themealdb:1",
    "themealdb:2"
  ]);
  assert.equal(recipes[0].cuisine, "Nigerian");
  assert.equal(recipes[0].imageUrl, "https://example.com/jollof.jpg");
});

test("broad cuisine browsing caps provider requests", async () => {
  let filterRequests = 0;
  const areas = [
    "Nigerian", "Ghanaian", "Senegalese", "Ivorian", "Sierra Leonean",
    "Liberian", "Gambian", "Togolese", "Beninese", "Burkinabe"
  ];
  const client = {
    get: async (path) => {
      if (path === "/list.php") {
        return { data: { meals: areas.map((strArea) => ({ strArea })) } };
      }
      filterRequests += 1;
      return { data: { meals: [] } };
    }
  };

  await searchRecipes("", "African", client);
  assert.equal(filterRequests, 8);
});

test("random provider recipe is normalized for the featured feed", async () => {
  const client = {
    get: async (path) => {
      assert.equal(path, "/random.php");
      return {
        data: {
          meals: [{
            idMeal: "52772",
            strMeal: "Jollof Rice",
            strMealThumb: "https://example.com/jollof.jpg",
            strInstructions: "Cook the rice."
          }]
        }
      };
    }
  };

  const recipe = await getRandomRecipe(client);
  assert.equal(recipe.id, "themealdb:52772");
  assert.equal(recipe.title, "Jollof Rice");
});

test("random provider rejects an empty response", async () => {
  await assert.rejects(
    () => getRandomRecipe({ get: async () => ({ data: { meals: null } }) }),
    (error) => error.statusCode === 502
  );
});

test("provider timeout is converted to a 504 error", async () => {
  const client = {
    get: async () => {
      const error = new Error("timeout");
      error.code = "ETIMEDOUT";
      throw error;
    }
  };

  await assert.rejects(
    () => searchRecipes("jollof", null, client),
    (error) => error.statusCode === 504
  );
});

test("provider identifier is restricted to TheMealDB IDs", async () => {
  await assert.rejects(
    () => getRecipe("https://example.com/recipe"),
    (error) => error.statusCode === 400
  );
});

test("search validation rejects missing queries", () => {
  const result = recipeSearchSchema.safeParse({});
  assert.equal(result.success, false);
});

test("search validation accepts cuisine-only browsing", () => {
  const result = recipeSearchSchema.safeParse({ cuisine: "West African" });
  assert.equal(result.success, true);
});

test("recipe discovery rejects a missing image", async () => {
  await assert.rejects(
    () => recipesService.discoverRecipes(null),
    (error) => error.statusCode === 400
  );
});

test("extracts text from a Gemini response", () => {
  const text = extractGeminiTextContent({
    data: {
      candidates: [{
        content: {
          parts: [{ text: '{"dishName":"Jollof Rice"}' }]
        }
      }]
    }
  });

  assert.equal(text, '{"dishName":"Jollof Rice"}');
});

test("discovery controller forwards a missing image as a validation error", async () => {
  let forwardedError = null;
  await discoverRecipesController(
    { file: null },
    {},
    (error) => { forwardedError = error; }
  );

  assert.equal(forwardedError?.statusCode, 400);
});

test("provider search removes duplicate recipe IDs", async () => {
  const client = {
    get: async () => ({
      data: {
        meals: [
          { idMeal: "52772", strMeal: "Jollof" },
          { idMeal: "52772", strMeal: "Jollof duplicate" }
        ]
      }
    })
  };

  const recipes = await searchRecipes("jollof", null, client);
  assert.equal(recipes.length, 1);
});

test("provider detail lookup returns not found for an unknown meal", async () => {
  const client = {
    get: async () => ({ data: { meals: null } })
  };

  await assert.rejects(
    () => getRecipe("themealdb:999999", client),
    (error) => error.statusCode === 404
  );
});


test("West African cuisine includes Nigerian and Ghanaian provider areas", async () => {
  const client = {
    get: async () => ({
      data: { meals: [
        { idMeal: "1", strMeal: "Nigerian Jollof", strArea: "Nigerian" },
        { idMeal: "2", strMeal: "Ghana Jollof", strArea: "Ghanaian" },
        { idMeal: "3", strMeal: "Moroccan Tagine", strArea: "Moroccan" }
      ] }
    })
  };
  const recipes = await searchRecipes("jollof", "West African", client);
  assert.deepEqual(recipes.map((recipe) => recipe.id), ["themealdb:1", "themealdb:2"]);
});

test("specific Nigerian cuisine still matches Nigerian recipes", async () => {
  const client = {
    get: async () => ({
      data: { meals: [
        { idMeal: "1", strMeal: "Jollof", strArea: "Nigerian" },
        { idMeal: "2", strMeal: "Jollof", strArea: "Ghanaian" }
      ] }
    })
  };
  const recipes = await searchRecipes("jollof", "Nigerian", client);
  assert.deepEqual(recipes.map((recipe) => recipe.id), ["themealdb:1"]);
});

test("cuisine filters retain recipes without provider cuisine metadata", async () => {
  const client = {
    get: async () => ({
      data: { meals: [
        { idMeal: "1", strMeal: "Jollof", strArea: "Nigerian" },
        { idMeal: "2", strMeal: "Jollof" }
      ] }
    })
  };
  const recipes = await searchRecipes("jollof", "West African", client);
  assert.deepEqual(recipes.map((recipe) => recipe.id), ["themealdb:1", "themealdb:2"]);
});
