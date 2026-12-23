import * as foodRecognition from "../../services/ai/foodRecognition.service.js";
import * as mealRecognition from "../../services/ai/mealRecognition.service.js";
import * as foodLookup from "../../services/food-database/foodLookup.service.js";
import * as nutritionCalculator from "../../services/nutrition/nutritionCalculator.service.js";

function hasPositiveNutrition(nutrition) {
  if (!nutrition || typeof nutrition !== "object") return false;
  return (
    Number(nutrition.calories) > 0 ||
    Number(nutrition.protein) > 0 ||
    Number(nutrition.carbohydrates) > 0 ||
    Number(nutrition.fat) > 0
  );
}

async function lookupMatchingNutrition(foodName, estimatedServingSize) {
  const query = String(foodName || "").trim();
  if (!query || query.toLowerCase() === "unclear") {
    return null;
  }

  try {
    const searchResult = await foodLookup.searchFoods(query, 1, 5);
    const match = (searchResult?.products || []).find((p) =>
      hasPositiveNutrition(p?.nutrition)
    );

    if (!match) return null;

    const unit = String(estimatedServingSize?.unit || "").toLowerCase();
    const servingVal = Number(estimatedServingSize?.value);
    const canScaleToServing =
      Number.isFinite(servingVal) &&
      servingVal > 0 &&
      (unit === "g" || unit === "ml");

    let nutrition = match.nutrition;
    let nutritionBasis = "per_100g";

    if (canScaleToServing) {
      const calc = nutritionCalculator.calculateNutrition([
        {
          servingSize: servingVal,
          referenceSize: 100,
          nutrition: match.nutrition
        }
      ]);
      nutrition = calc.totalNutrition;
      nutritionBasis = "estimated_serving";
    }

    return {
      nutrition,
      nutritionBasis,
      nutritionSource: "open_food_facts",
      matchedProduct: {
        name: match.name,
        brand: match.brand || null,
        barcode: match.barcode || null
      }
    };
  } catch {
    return null;
  }
}

// Recognize an individual food
export const recognizeFood = async (image) => {
  if (!image) {
    const error = new Error("Food image is required.");
    error.statusCode = 400;
    throw error;
  }

  const result = await foodRecognition.recognizeFood(image);
  const nutritionMatch = await lookupMatchingNutrition(
    result.name,
    result.estimatedServingSize
  );

  return {
    ...result,
    ...(nutritionMatch || {
      nutrition: null,
      nutritionBasis: null,
      nutritionSource: null,
      matchedProduct: null
    })
  };
};

// Recognize a complete meal
export const recognizeMeal = async (image) => {
  if (!image) {
    const error = new Error("Meal image is required.");
    error.statusCode = 400;
    throw error;
  }

  const result = await mealRecognition.recognizeMeal(image);

  const enrichedItems = await Promise.all(
    (result.items || []).map(async (item) => {
      const match = await lookupMatchingNutrition(
        item.name,
        item.estimatedServingSize
      );
      return {
        ...item,
        ...(match || {
          nutrition: null,
          nutritionBasis: null,
          nutritionSource: null,
          matchedProduct: null
        })
      };
    })
  );

  const matchedItems = enrichedItems.filter((item) =>
    hasPositiveNutrition(item.nutrition)
  );

  let totalNutrition = null;
  if (matchedItems.length > 0) {
    const fields = [
      "calories",
      "protein",
      "carbohydrates",
      "fat",
      "sugar",
      "fiber",
      "sodium"
    ];
    totalNutrition = {};
    for (const field of fields) {
      const sum = matchedItems.reduce(
        (acc, it) => acc + (Number(it.nutrition?.[field]) || 0),
        0
      );
      totalNutrition[field] = Number(sum.toFixed(2));
    }
  }

  return {
    ...result,
    items: enrichedItems,
    totalNutrition,
    nutritionSource: matchedItems.length > 0 ? "open_food_facts" : null
  };
};
