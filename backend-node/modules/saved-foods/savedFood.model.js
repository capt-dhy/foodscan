
import mongoose from "mongoose";

const savedFoodSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    foodType: {
      type: String,
      enum: ["product", "food", "meal"],
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    brand: {
      type: String,
      default: null,
      trim: true
    },

    image: {
      type: String,
      default: null
    },

    barcode: {
      type: String,
      default: null
    },

    nutrition: {
      calories: { type: Number, default: 0, min: 0 },
      protein: { type: Number, default: 0, min: 0 },
      carbohydrates: { type: Number, default: 0, min: 0 },
      fat: { type: Number, default: 0, min: 0 },
      sugar: { type: Number, default: 0, min: 0 },
      fiber: { type: Number, default: 0, min: 0 },
      sodium: { type: Number, default: 0, min: 0 }
    },

    source: {
      type: String,
      enum: ["open_food_facts", "ai", "manual"],
      default: "manual"
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate saved entries for the same user
savedFoodSchema.index(
  { user: 1, foodType: 1, barcode: 1 },
  {
    unique: true,
    partialFilterExpression: {
      barcode: { $type: "string" }
    }
  }
);

savedFoodSchema.index({ user: 1, createdAt: -1 });

const SavedFood = mongoose.model("SavedFood", savedFoodSchema);

export default SavedFood;
