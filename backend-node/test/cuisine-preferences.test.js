import test from "node:test";
import assert from "node:assert/strict";
import { updateProfileSchema } from "../validators/auth.validator.js";

test("profile preferences accept trimmed cuisine names", () => {
  const parsed = updateProfileSchema.parse({ cuisinePreferences: [" Nigerian ", "West African"] });
  assert.deepEqual(parsed.cuisinePreferences, ["Nigerian", "West African"]);
});

test("profile preferences reject empty items and more than 15 cuisines", () => {
  assert.equal(updateProfileSchema.safeParse({ cuisinePreferences: [" "] }).success, false);
  assert.equal(updateProfileSchema.safeParse({ cuisinePreferences: Array.from({ length: 16 }, (_, index) => `Cuisine ${index}`) }).success, false);
});
