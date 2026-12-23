import { z } from "zod";

export const recipeSearchSchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  cuisine: z.string().trim().min(1).max(50).optional()
}).strict().refine(
  ({ q, cuisine }) => Boolean(q || cuisine),
  { message: "A search query or cuisine is required." }
);
