
import * as nutritionService from "./nutrition.service.js";

// Calculate nutrition
export const calculateNutrition = async (req, res, next) => {
  try {
    const result = await nutritionService.calculateNutrition(req.body);

    res.status(200).json({
      success: true,
      message: "Nutrition calculated successfully.",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// Get nutrition information
export const getNutritionInfo = async (req, res, next) => {
  try {
    const food = await nutritionService.getNutritionInfo(
      req.params.foodId
    );

    res.status(200).json({
      success: true,
      data: food
    });
  } catch (error) {
    next(error);
  }
};
