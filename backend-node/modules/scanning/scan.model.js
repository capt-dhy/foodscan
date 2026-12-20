
import mongoose from "mongoose";

const scanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    scanType: {
      type: String,
      enum: ["barcode", "food", "meal"],
      required: true
    },

    inputValue: {
      type: String,
      default: null
    },

    image: {
      type: String,
      default: null
    },

    result: {
      name: { type: String, default: null },
      brand: { type: String, default: null },
      description: { type: String, default: null },
      category: { type: String, default: null }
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
    },

    status: {
      type: String,
      enum: ["successful", "not_found", "failed"],
      default: "successful"
    }
  },
  {
    timestamps: true
  }
);

// Indexes
scanSchema.index({ user: 1, createdAt: -1 });
scanSchema.index({ scanType: 1 });
scanSchema.index({ inputValue: 1 });

const Scan = mongoose.model("Scan", scanSchema);

export default Scan;
