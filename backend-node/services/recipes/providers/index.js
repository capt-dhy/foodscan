import * as themealdb from "./themealdb.provider.js";
import { env } from "../../../config/env.js";

export function getRecipeProvider() {
  if (env.recipeProvider !== "themealdb") {
    const error = new Error(
      "The configured recipe provider is not supported."
    );
    error.statusCode = 500;
    throw error;
  }

  return themealdb;
}
