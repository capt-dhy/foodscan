import { z } from "zod";

export const recipeSearchSchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  cuisine: z.string().trim().min(1).max(50).optional()
}).strict().refine(
  ({ q, cuisine }) => Boolean(q || cuisine),
  { message: "A search query or cuisine is required." }
);

export const recipeFeedSchema = z.object({
  cuisines: z.string().trim().max(500).optional().default(""),
  limit: z.coerce.number().int().min(1).max(30).optional().default(12)
}).strict();
