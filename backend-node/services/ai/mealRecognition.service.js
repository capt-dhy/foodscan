
import { z } from "zod";
import { createOpenRouterChatCompletion } from "./openRouter.service.js";
import { createGeminiVisionCompletion } from "./gemini.service.js";
import { env } from "../../config/env.js";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const nutritionItemSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  estimatedServingSize: z.object({
    value: z.number().positive().nullable(),
    unit: z.string().trim().min(1).nullable()
  }).refine(
    ({ value, unit }) => (value === null) === (unit === null)
  ),
  confidence: z.number().min(0).max(1),
  ingredients: z.array(z.string().trim().min(1))
}).strict();

const mealRecognitionSchema = z.object({
  mealName: z.string().trim().min(1),
  description: z.string().trim().min(1),
  mealType: z.enum([
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "other"
  ]),
  items: z.array(nutritionItemSchema).min(1),
  confidence: z.number().min(0).max(1),
  recognitionNotes: z.string().trim().min(1)
}).strict();

const imageSignatures = {
  "image/jpeg": (buffer) =>
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff,

  "image/png": (buffer) =>
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a
      ])
    ),

  "image/webp": (buffer) =>
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
};

const systemPrompt = [
  "You are a food recognition assistant.",
  "Analyze the entire uploaded meal image.",
  "Identify each clearly visible food component separately.",
  "Do not combine different foods into one item.",
  "For example, identify rice, chicken, vegetables and sauce as separate items when visible.",
  "Estimate the serving size of each food independently.",
  "Use grams (g), milliliters (ml), or servings where appropriate.",
  "Use null for both serving value and unit when an estimate is not reliable.",
  "Do not invent ingredients that cannot be visually identified.",
  "Do not invent nutritional values or claim exact measurements.",
  "Choose a meal name that describes the overall meal.",
  "Select the most likely meal type based on the image, or use other if uncertain.",
  "Confidence must be between 0 and 1.",
  "If the image is not food or is too unclear to identify, return one item named 'Unclear' with low confidence and explain the issue in recognitionNotes.",
  "Return only a valid JSON object matching the requested schema.",
  "Do not return Markdown or code fences."
].join(" ");

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

function validateImage(file) {
  if (!file) {
    throw createError("A meal image is required.", 400);
  }

  if (!Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw createError("The uploaded image is empty or invalid.", 400);
  }

  if (file.buffer.length > MAX_IMAGE_BYTES) {
    throw createError("The uploaded image must not exceed 8 MB.", 413);
  }

  const validateSignature = imageSignatures[file.mimetype];

  if (!validateSignature || !validateSignature(file.buffer)) {
    throw createError(
      "Unsupported or invalid image format. Upload a JPEG, PNG, or WEBP image.",
      415
    );
  }
}

export async function recognizeMeal(file) {
  validateImage(file);

  const imageBase64 = file.buffer.toString("base64");
  const userPrompt =
    "Identify every clearly visible food component in this meal and estimate their individual serving sizes.";

  let content;
  if (env.aiProvider === "gemini") {
    content = await createGeminiVisionCompletion({
      systemPrompt,
      userPrompt,
      imageBase64,
      mimeType: file.mimetype,
      maxTokens: 1200,
      responseSchema: {
        type: "OBJECT",
        properties: {
          mealName: { type: "STRING" },
          description: { type: "STRING" },
          mealType: {
            type: "STRING",
            enum: ["breakfast", "lunch", "dinner", "snack", "other"]
          },
          items: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                name: { type: "STRING" },
                description: { type: "STRING" },
                estimatedServingSize: {
                  type: "OBJECT",
                  properties: {
                    value: { type: "NUMBER", nullable: true },
                    unit: { type: "STRING", nullable: true }
                  },
                  required: ["value", "unit"]
                },
                confidence: { type: "NUMBER" },
                ingredients: {
                  type: "ARRAY",
                  items: { type: "STRING" }
                }
              },
              required: [
                "name",
                "description",
                "estimatedServingSize",
                "confidence",
                "ingredients"
              ]
            }
          },
          confidence: { type: "NUMBER" },
          recognitionNotes: { type: "STRING" }
        },
        required: [
          "mealName",
          "description",
          "mealType",
          "items",
          "confidence",
          "recognitionNotes"
        ]
      }
    });
  } else if (env.aiProvider === "openrouter") {
    content = await createOpenRouterChatCompletion({
      maxTokens: 1200,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: userPrompt
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${file.mimetype};base64,${imageBase64}`,
                detail: "high"
              }
            }
          ]
        }
      ]
    });
  } else {
    throw createError(
      "The configured AI provider is not supported.",
      500
    );
  }

  let result;

  try {
    result = JSON.parse(content);
  } catch {
    throw createError(
      "Meal recognition provider returned invalid JSON.",
      502
    );
  }

  const validation = mealRecognitionSchema.safeParse(result);

  if (!validation.success) {
    throw createError(
      "Meal recognition provider returned an invalid result.",
      502
    );
  }

  return validation.data;
}
