import mongoose from "mongoose";

const savedRecipeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  recipeId: { type: String, required: true, trim: true },
  provider: { type: String, default: "themealdb", trim: true },
  title: { type: String, required: true, trim: true },
  imageUrl: { type: String, default: null, trim: true },
  cuisine: { type: String, default: null, trim: true },
  category: { type: String, default: null, trim: true },
  sourceUrl: { type: String, default: null, trim: true }
}, { timestamps: true });

savedRecipeSchema.index({ user: 1, recipeId: 1 }, { unique: true });

const SavedRecipe = mongoose.model("SavedRecipe", savedRecipeSchema);
export default SavedRecipe;
