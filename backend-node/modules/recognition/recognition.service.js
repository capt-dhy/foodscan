
import * as foodRecognition from "../../services/ai/foodRecognition.service.js";
import * as mealRecognition from "../../services/ai/mealRecognition.service.js";

// Recognize an individual food
export const recognizeFood = async (image) => {
  if (!image) {
    const error = new Error("Food image is required.");
    error.statusCode = 400;
    throw error;
  }

  const result = await foodRecognition.recognizeFood(image);

  return result;
};

// Recognize a complete meal
export const recognizeMeal = async (image) => {
  if (!image) {
    const error = new Error("Meal image is required.");
    error.statusCode = 400;
    throw error;
  }

  const result = await mealRecognition.recognizeMeal(image);

  return result;
};
