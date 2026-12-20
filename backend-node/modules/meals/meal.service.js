
import Meal from "./meal.model.js";

// Create a new meal
export const createMeal = async (userId, data) => {
  const meal = await Meal.create({
    user: userId,
    name: data.name || "My Meal",
    image: data.image || null,
    mealType: data.mealType || "other",
    recognitionMethod: data.recognitionMethod,
    items: data.items,
    totalNutrition: data.totalNutrition
  });

  return meal;
};

// Get all meals belonging to a user
export const getUserMeals = async (userId) => {
  return await Meal.find({ user: userId })
    .sort({ createdAt: -1 });
};

// Get one meal
export const getMealById = async (userId, mealId) => {
  const meal = await Meal.findOne({
    _id: mealId,
    user: userId
  });

  if (!meal) {
    const error = new Error("Meal not found.");
    error.statusCode = 404;
    throw error;
  }

  return meal;
};

// Update a meal
export const updateMeal = async (userId, mealId, data) => {
  const allowedFields = [
    "name",
    "image",
    "mealType",
    "recognitionMethod",
    "items",
    "totalNutrition"
  ];
  const updates = Object.fromEntries(
    allowedFields
      .filter((field) => data[field] !== undefined)
      .map((field) => [field, data[field]])
  );

  const meal = await Meal.findOneAndUpdate(
    {
      _id: mealId,
      user: userId
    },
    {
      $set: updates
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!meal) {
    const error = new Error("Meal not found.");
    error.statusCode = 404;
    throw error;
  }

  return meal;
};

// Delete a meal
export const deleteMeal = async (userId, mealId) => {
  const meal = await Meal.findOneAndDelete({
    _id: mealId,
    user: userId
  });

  if (!meal) {
    const error = new Error("Meal not found.");
    error.statusCode = 404;
    throw error;
  }

  return meal;
};
