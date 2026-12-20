import { z } from "zod";

const nutritionSchema = z.object({
  calories: z.number().nonnegative().optional(),
  protein: z.number().nonnegative().optional(),
  carbohydrates: z.number().nonnegative().optional(),
  fat: z.number().nonnegative().optional(),
  sugar: z.number().nonnegative().optional(),
  fiber: z.number().nonnegative().optional(),
  sodium: z.number().nonnegative().optional()
});

export const saveFoodSchema = z.object({
  foodType: z.enum(["product", "food", "meal"]),
  name: z.string().trim().min(1, "Name is required."),
  brand: z.string().trim().nullable().optional(),
  image: z.string().nullable().optional(),
  barcode: z.string().nullable().optional(),
  nutrition: nutritionSchema.optional(),
  source: z.enum(["open_food_facts", "ai", "manual"]).optional()
});