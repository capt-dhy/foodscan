
import Feedback from "./feedback.model.js";
import SavedFood from "../saved-foods/savedFood.model.js";

// Create feedback
export const createFeedback = async (data) => {
  if (data.relatedProduct) {
    const relatedProduct = await SavedFood.findOne({
      _id: data.relatedProduct,
      user: data.user
    }).select("_id");

    if (!relatedProduct) {
      const error = new Error("Related saved food not found.");
      error.statusCode = 404;
      throw error;
    }
  }

  const feedback = await Feedback.create({
    user: data.user || null,
    type: data.type,
    subject: data.subject,
    message: data.message,
    relatedProduct: data.relatedProduct || null
  });

  return feedback;
};

// Get feedback submitted by a user
export const getUserFeedback = async (userId) => {
  const feedback = await Feedback.find({ user: userId })
    .populate("relatedProduct")
    .sort({ createdAt: -1 });

  return feedback;
};
