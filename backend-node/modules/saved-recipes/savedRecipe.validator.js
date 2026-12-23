import { z } from "zod";

const nullableText = z.string().trim().min(1).nullable().optional();

export const saveRecipeSchema = z.object({
  recipeId: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(200),
  provider: z.string().trim().min(1).max(50).optional().default("themealdb"),
  imageUrl: nullableText,
  cuisine: nullableText,
  category: nullableText,
  sourceUrl: z.string().trim().url().nullable().optional()
}).strict();
