import { z } from "zod";

export const recipeSearchSchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  cuisine: z.string().trim().min(1).max(50).optional(),
  country: z.string().trim().min(1).max(60).optional(),
  diet: z.string().trim().min(1).max(40).optional()
}).strict().refine(
  ({ q, cuisine, country }) => Boolean(q || cuisine || country),
  { message: "A search query, cuisine, or country is required." }
);

export const recipeFeedSchema = z.object({
  cuisines: z.string().trim().max(500).optional().default(""),
  limit: z.coerce.number().int().min(1).max(30).optional().default(12)
}).strict();
