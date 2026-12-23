import test from "node:test";
import assert from "node:assert/strict";
import { saveRecipeSchema } from "../modules/saved-recipes/savedRecipe.validator.js";

test("saved recipe validation trims strings and defaults provider", () => {
  const result = saveRecipeSchema.parse({ recipeId: " themealdb:52772 ", title: " Jollof ", imageUrl: null });
  assert.equal(result.recipeId, "themealdb:52772");
  assert.equal(result.title, "Jollof");
  assert.equal(result.provider, "themealdb");
  assert.equal(result.imageUrl, null);
});

test("saved recipe validation rejects missing title and malformed source URLs", () => {
  assert.equal(saveRecipeSchema.safeParse({ recipeId: "themealdb:1" }).success, false);
  assert.equal(saveRecipeSchema.safeParse({ recipeId: "themealdb:1", title: "Rice", sourceUrl: "bad-url" }).success, false);
});
