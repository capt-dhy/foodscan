import { z } from "zod";

export const recipeSearchSchema = z.object({
  q: z.string().trim().min(1).max(100),
  cuisine: z.string().trim().min(1).max(50).optional()
}).strict();
