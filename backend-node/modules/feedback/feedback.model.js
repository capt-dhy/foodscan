
import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    type: {
      type: String,
      enum: [
        "incorrect_nutrition",
        "wrong_recognition",
        "missing_product",
        "bug_report",
        "suggestion",
        "other"
      ],
      required: true
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },

    relatedProduct: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SavedFood",
      default: null
    },

    status: {
      type: String,
      enum: ["pending", "reviewing", "resolved", "rejected"],
      default: "pending"
    }
  },
  {
    timestamps: true
  }
);

// Indexes for filtering feedback
feedbackSchema.index({ status: 1, createdAt: -1 });
feedbackSchema.index({ user: 1, createdAt: -1 });

const Feedback = mongoose.model("Feedback", feedbackSchema);

export default Feedback;
