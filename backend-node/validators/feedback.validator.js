import { z } from "zod";

export const createFeedbackSchema = z.object({
  type: z.enum([
    "incorrect_nutrition",
    "wrong_recognition",
    "missing_product",
    "bug_report",
    "suggestion",
    "other"
  ]),
  subject: z
    .string()
    .trim()
    .min(1, "Subject is required.")
    .max(120, "Subject must be 120 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(1, "Message is required.")
    .max(2000, "Message must be 2000 characters or fewer."),
  relatedProduct: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Related product must be a valid ID.")
    .nullable()
    .optional()
});