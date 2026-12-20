
import SavedFood from "./savedFood.model.js";

// Save a food
export const saveFood = async (userId, data) => {
  const savedFood = await SavedFood.create({
    user: userId,
    foodType: data.foodType,
    name: data.name,
    brand: data.brand || null,
    image: data.image || null,
    barcode: data.barcode || null,
    nutrition: data.nutrition || {},
    source: data.source || "manual"
  });

  return savedFood;
};

// Get all saved foods
export const getSavedFoods = async (userId) => {
  return SavedFood.find({ user: userId }).sort({ createdAt: -1 });
};

// Get one saved food
export const getSavedFoodById = async (userId, foodId) => {
  const food = await SavedFood.findOne({
    _id: foodId,
    user: userId
  });

  if (!food) {
    const error = new Error("Saved food not found.");
    error.statusCode = 404;
    throw error;
  }

  return food;
};

// Delete saved food
export const removeSavedFood = async (userId, foodId) => {
  const food = await SavedFood.findOneAndDelete({
    _id: foodId,
    user: userId
  });

  if (!food) {
    const error = new Error("Saved food not found.");
    error.statusCode = 404;
    throw error;
  }

  return food;
};
