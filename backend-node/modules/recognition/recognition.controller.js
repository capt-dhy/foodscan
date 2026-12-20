
import * as recognitionService from "./recognition.service.js";

// Recognize individual food
export const recognizeFood = async (req, res, next) => {
  try {
    const result = await recognitionService.recognizeFood(
      req.file
    );

    res.status(200).json({
      success: true,
      message: "Food recognized successfully.",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// Recognize complete meal
export const recognizeMeal = async (req, res, next) => {
  try {
    const result = await recognitionService.recognizeMeal(
      req.file
    );

    res.status(200).json({
      success: true,
      message: "Meal recognized successfully.",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
