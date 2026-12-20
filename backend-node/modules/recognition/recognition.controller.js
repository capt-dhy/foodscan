
import * as recognitionService from "./recognition.service.js";
import {
  assertCloudinaryConfigured,
  uploadImage as storeImage
} from "../../services/cloudinary.service.js";

// Recognize individual food
export const recognizeFood = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Food image is required.");
      error.statusCode = 400;
      throw error;
    }

    assertCloudinaryConfigured();
    const result = await recognitionService.recognizeFood(
      req.file
    );
    const image = await storeImage(req.file, "foodscan/recognition/food");

    res.status(200).json({
      success: true,
      message: "Food recognized successfully.",
      data: { ...result, image: image.url }
    });
  } catch (error) {
    next(error);
  }
};

// Recognize complete meal
export const recognizeMeal = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Meal image is required.");
      error.statusCode = 400;
      throw error;
    }

    assertCloudinaryConfigured();
    const result = await recognitionService.recognizeMeal(
      req.file
    );
    const image = await storeImage(req.file, "foodscan/recognition/meals");

    res.status(200).json({
      success: true,
      message: "Meal recognized successfully.",
      data: { ...result, image: image.url }
    });
  } catch (error) {
    next(error);
  }
};
