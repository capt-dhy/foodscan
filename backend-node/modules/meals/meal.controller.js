
import * as mealService from "./meal.service.js";
import { uploadImage as storeImage } from "../../services/cloudinary.service.js";

// Create meal
export const createMeal = async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (req.file) {
      const image = await storeImage(req.file, "foodscan/meals");
      data.image = image.url;
    }

    const meal = await mealService.createMeal(
      req.user.id,
      data
    );

    res.status(201).json({
      success: true,
      message: "Meal created successfully.",
      data: meal
    });

  } catch (error) {
    next(error);
  }
};

// Get all meals
export const getUserMeals = async (req, res, next) => {
  try {
    const meals = await mealService.getUserMeals(req.user.id);

    res.status(200).json({
      success: true,
      count: meals.length,
      data: meals
    });

  } catch (error) {
    next(error);
  }
};

// Get one meal
export const getMealById = async (req, res, next) => {
  try {
    const meal = await mealService.getMealById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: meal
    });

  } catch (error) {
    next(error);
  }
};

// Update meal
export const updateMeal = async (req, res, next) => {
  try {
    const data = { ...req.body };
    if (req.file) {
      const image = await storeImage(req.file, "foodscan/meals");
      data.image = image.url;
    }

    const meal = await mealService.updateMeal(
      req.user.id,
      req.params.id,
      data
    );

    res.status(200).json({
      success: true,
      message: "Meal updated successfully.",
      data: meal
    });

  } catch (error) {
    next(error);
  }
};

// Delete meal
export const deleteMeal = async (req, res, next) => {
  try {
    await mealService.deleteMeal(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: "Meal deleted successfully."
    });

  } catch (error) {
    next(error);
  }
};
