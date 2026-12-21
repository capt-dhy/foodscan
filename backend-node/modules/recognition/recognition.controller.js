
import * as recognitionService from "./recognition.service.js";
import {
  uploadImage as storeImage
} from "../../services/cloudinary.service.js";
import { env } from "../../config/env.js";

async function storeRecognitionImage(file, folder) {
  if (
    !env.cloudinaryCloudName ||
    !env.cloudinaryApiKey ||
    !env.cloudinaryApiSecret
  ) {
    return null;
  }

  try {
    return await storeImage(file, folder);
  } catch (error) {
    console.error(
      "Recognition image storage failed.",
      error?.name || "Error"
    );
    return null;
  }
}

// Recognize individual food
export const recognizeFood = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error("Food image is required.");
      error.statusCode = 400;
      throw error;
    }

    const result = await recognitionService.recognizeFood(
      req.file
    );
    const image = await storeRecognitionImage(
      req.file,
      "foodscan/recognition/food"
    );

    res.status(200).json({
      success: true,
      message: "Food recognized successfully.",
      data: { ...result, ...(image ? { image: image.url } : {}) }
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

    const result = await recognitionService.recognizeMeal(
      req.file
    );
    const image = await storeRecognitionImage(
      req.file,
      "foodscan/recognition/meals"
    );

    res.status(200).json({
      success: true,
      message: "Meal recognized successfully.",
      data: { ...result, ...(image ? { image: image.url } : {}) }
    });
  } catch (error) {
    next(error);
  }
};
