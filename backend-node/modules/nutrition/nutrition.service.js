
import * as nutritionCalculator from "../../services/nutrition/nutritionCalculator.service.js";
import * as foodLookup from "../../services/food-database/foodLookup.service.js";

// Calculate nutrition for food
export const calculateNutrition = async (data) => {
  if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
    const error = new Error("At least one food item is required.");
    error.statusCode = 400;
    throw error;
  }

  return nutritionCalculator.calculateNutrition(data.items);
};

// Get nutrition information for a food
export const getNutritionInfo = async (foodId) => {
  const food = await foodLookup.getFoodById(foodId);

  if (!food) {
    const error = new Error("Food information not found.");
    error.statusCode = 404;
    throw error;
  }

  return food;
};
