
import * as savedFoodService from "./savedFood.service.js";
import { saveFoodSchema } from "../../validators/food.validator.js";
import { uploadImage as storeImage } from "../../services/cloudinary.service.js";

// Save a food
export const saveFood = async (req, res, next) => {
  try {
    const foodData = saveFoodSchema.parse(req.body);
    if (req.file) {
      const image = await storeImage(req.file, "foodscan/saved-foods");
      foodData.image = image.url;
    }
    const food = await savedFoodService.saveFood(
      req.user.id,
      foodData
    );

    res.status(201).json({
      success: true,
      message: "Food saved successfully.",
      data: food
    });
  } catch (error) {
    next(error);
  }
};

// Get all saved foods
export const getSavedFoods = async (req, res, next) => {
  try {
    const foods = await savedFoodService.getSavedFoods(req.user.id);

    res.status(200).json({
      success: true,
      count: foods.length,
      data: foods
    });
  } catch (error) {
    next(error);
  }
};

// Get one saved food
export const getSavedFoodById = async (req, res, next) => {
  try {
    const food = await savedFoodService.getSavedFoodById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: food
    });
  } catch (error) {
    next(error);
  }
};

// Remove saved food
export const removeSavedFood = async (req, res, next) => {
  try {
    await savedFoodService.removeSavedFood(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: "Food removed from saved items."
    });
  } catch (error) {
    next(error);
  }
};
