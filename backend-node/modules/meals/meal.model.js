
import mongoose from "mongoose";

const mealItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    servingSize: {
      value: {
        type: Number,
        required: true,
        min: 0
      },
      unit: {
        type: String,
        default: "g"
      }
    },

    nutrition: {
      calories: { type: Number, default: 0, min: 0 },
      protein: { type: Number, default: 0, min: 0 },
      carbohydrates: { type: Number, default: 0, min: 0 },
      fat: { type: Number, default: 0, min: 0 },
      sugar: { type: Number, default: 0, min: 0 },
      fiber: { type: Number, default: 0, min: 0 },
      sodium: { type: Number, default: 0, min: 0 }
    }
  },
  { _id: false }
);

const mealSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    name: {
      type: String,
      trim: true,
      default: "My Meal"
    },

    image: {
      type: String,
      default: null
    },

    mealType: {
      type: String,
      enum: ["breakfast", "lunch", "dinner", "snack", "other"],
      default: "other"
    },

    recognitionMethod: {
      type: String,
      enum: ["ai", "manual"],
      required: true
    },

    items: {
      type: [mealItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: "A meal must contain at least one food item."
      }
    },

    totalNutrition: {
      calories: { type: Number, default: 0, min: 0 },
      protein: { type: Number, default: 0, min: 0 },
      carbohydrates: { type: Number, default: 0, min: 0 },
      fat: { type: Number, default: 0, min: 0 },
      sugar: { type: Number, default: 0, min: 0 },
      fiber: { type: Number, default: 0, min: 0 },
      sodium: { type: Number, default: 0, min: 0 }
    }
  },
  {
    timestamps: true
  }
);

// Indexes for faster user history queries
mealSchema.index({ user: 1, createdAt: -1 });

const Meal = mongoose.model("Meal", mealSchema);

export default Meal;
