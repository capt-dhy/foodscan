
import * as openFoodFacts from "./openFoodFacts.service.js";

// Normalize product nutrition values
const normalizeNutrition = (nutriments = {}) => ({
  calories: Number(nutriments["energy-kcal_100g"] || 0),
  protein: Number(nutriments.proteins_100g || 0),
  carbohydrates: Number(nutriments.carbohydrates_100g || 0),
  fat: Number(nutriments.fat_100g || 0),
  sugar: Number(nutriments.sugars_100g || 0),
  fiber: Number(nutriments.fiber_100g || 0),

  // Open Food Facts reports sodium in grams.
  // Convert to milligrams.
  sodium: Number(nutriments.sodium_100g || 0) * 1000
});

// Normalize product information
const normalizeProduct = (product) => ({
  id: product.code || null,
  barcode: product.code || null,
  name: product.product_name || "Unknown product",
  brand: product.brands || null,
  image: product.image_url || null,
  ingredients: product.ingredients_text || null,
  categories: product.categories || null,
  allergens: product.allergens || null,
  nutrition: normalizeNutrition(product.nutriments),
  nutritionBasis: "per_100g",
  source: "open_food_facts"
});

// Get product by barcode
export const getFoodByBarcode = async (barcode) => {
  if (!barcode?.trim()) {
    const error = new Error("Barcode is required.");
    error.statusCode = 400;
    throw error;
  }

  const product = await openFoodFacts.getProductByBarcode(barcode);

  if (!product) return null;

  return normalizeProduct(product);
};

// Search products by name
export const searchFoods = async (query, page = 1, pageSize = 20) => {
  if (!query?.trim()) {
    const error = new Error("Search query is required.");
    error.statusCode = 400;
    throw error;
  }

  const result = await openFoodFacts.searchProducts(
    query,
    page,
    pageSize
  );

  return {
    count: result.count,
    products: result.products.map(normalizeProduct)
  };
};

// Get product by barcode
export const getFoodById = async (barcode) => {
  return getFoodByBarcode(barcode);
};
