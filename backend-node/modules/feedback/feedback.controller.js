
import * as feedbackService from "./feedback.service.js";
import { createFeedbackSchema } from "../../validators/feedback.validator.js";

// Submit feedback
export const createFeedback = async (req, res, next) => {
  try {
    const feedbackData = createFeedbackSchema.parse(req.body);
    const feedback = await feedbackService.createFeedback({
      ...feedbackData,
      user: req.user?.id || null
    });

    res.status(201).json({
      success: true,
      message: "Feedback submitted successfully.",
      data: feedback
    });

  } catch (error) {
    next(error);
  }
};

// Get user's feedback
export const getMyFeedback = async (req, res, next) => {
  try {
    const feedback = await feedbackService.getUserFeedback(req.user.id);

    res.status(200).json({
      success: true,
      count: feedback.length,
      data: feedback
    });

  } catch (error) {
    next(error);
  }
};
