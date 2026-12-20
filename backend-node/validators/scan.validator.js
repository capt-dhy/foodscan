import { z } from "zod";

const nullableTextSchema = z.string().nullable().optional();

const nutritionSchema = z.object({
  calories: z.number().nonnegative().optional(),
  protein: z.number().nonnegative().optional(),
  carbohydrates: z.number().nonnegative().optional(),
  fat: z.number().nonnegative().optional(),
  sugar: z.number().nonnegative().optional(),
  fiber: z.number().nonnegative().optional(),
  sodium: z.number().nonnegative().optional()
}).strict();

export const createScanSchema = z.object({
  scanType: z.enum(["barcode", "food", "meal"]),
  inputValue: nullableTextSchema,
  image: nullableTextSchema,
  result: z.object({
    name: nullableTextSchema,
    brand: nullableTextSchema,
    description: nullableTextSchema,
    category: nullableTextSchema
  }).strict().optional(),
  nutrition: nutritionSchema.optional(),
  source: z.enum(["open_food_facts", "ai", "manual"]).optional(),
  status: z.enum(["successful", "not_found", "failed"]).optional()
}).strict();