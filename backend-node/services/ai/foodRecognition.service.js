import { z } from "zod";
import { createOpenRouterChatCompletion } from "./openRouter.service.js";
import {
  createGeminiChatCompletion,
  createGeminiVisionCompletion
} from "./gemini.service.js";
import { env } from "../../config/env.js";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const recognitionResultSchema = z
  .object({
    name: z.string().trim().min(1),
    description: z.string().trim().min(1),
    category: z.string().trim().min(1),
    estimatedServingSize: z
      .object({
        value: z.number().nonnegative().nullable(),
        unit: z.string().trim().min(1).nullable()
      })
      .refine(({ value, unit }) => (value === null) === (unit === null)),
    confidence: z.number().min(0).max(1),
    ingredients: z.array(z.string().trim().min(1)),
    recognitionNotes: z.string().trim().min(1)
  })
  .strict();

const dishRecognitionSchema = z.object({
  dishName: z.string().trim().min(1),
  normalizedName: z.string().trim().min(1),
  cuisine: z.string().trim().min(1).nullable(),
  confidence: z.number().min(0).max(1),
  alternatives: z.array(z.string().trim().min(1)).default([])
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
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    ),
  "image/webp": (buffer) =>
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
};

const systemPrompt = [
  "You identify the primary food in one uploaded image.",
  "Select the visually dominant or most prominent food as the primary item.",
  "Do not assume the image contains only one food.",
  "Do not infer exact nutritional values or ingredients that cannot be visually identified.",
  "If the image is unclear or not food, use name 'Unclear', category 'unknown', low confidence, and explain the issue.",
  "Return only a valid JSON object matching the requested fields."
].join(" ");

const dishSystemPrompt = [
  "Identify the most likely prepared dish in one uploaded food image.",
  "Support Nigerian and other African dish names precisely.",
  "Do not provide nutrition estimates or ingredients as recipe facts.",
  "Use a normalizedName that is suitable for a recipe search.",
  "Set cuisine to a cuisine or region name when reasonably identifiable, otherwise null.",
  "Return alternatives only for plausible but uncertain identifications.",
  "If unclear, use dishName 'Unclear', normalizedName 'unclear', cuisine null, low confidence, and alternatives [].",
  "Do not claim certainty for ambiguous images.",
  "Return only valid JSON."
].join(" ");

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export function parseRecognitionJson(content, providerName = "Food recognition") {
  if (typeof content !== "string") {
    throw createError(`${providerName} provider returned invalid JSON.`, 502);
  }

  const cleaned = content
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw createError(`${providerName} provider returned invalid JSON.`, 502);
  }
}

function validateImage(file) {
  if (!file) {
    throw createError("A food image is required.", 400);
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

export async function recognizeFood(file) {
  validateImage(file);

  const imageBase64 = file.buffer.toString("base64");
  const userPrompt =
    "Identify the primary food and return the requested structured result.";

  let content;
  if (env.aiProvider === "gemini") {
    content = await createGeminiVisionCompletion({
      systemPrompt,
      userPrompt,
      imageBase64,
      mimeType: file.mimetype,
      maxTokens: 600,
      responseSchema: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          description: { type: "STRING" },
          category: { type: "STRING" },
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
          },
          recognitionNotes: { type: "STRING" }
        },
        required: [
          "name",
          "description",
          "category",
          "estimatedServingSize",
          "confidence",
          "ingredients",
          "recognitionNotes"
        ]
      }
    });
  } else if (env.aiProvider === "openrouter") {
    content = await createOpenRouterChatCompletion({
      maxTokens: 500,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "text", text: userPrompt },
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
    throw createError("The configured AI provider is not supported.", 500);
  }

  const result = parseRecognitionJson(content);
  const validation = recognitionResultSchema.safeParse(result);
  if (!validation.success) {
    throw createError(
      "Food recognition provider returned an invalid result.",
      502
    );
  }
  return validation.data;
}

export async function recognizeDish(file) {
  validateImage(file);

  const imageBase64 = file.buffer.toString("base64");
  const userPrompt =
    "Identify the prepared dish and return only the structured dish identification.";

  let content;
  if (env.aiProvider === "gemini") {
    content = await createGeminiVisionCompletion({
      systemPrompt: dishSystemPrompt,
      userPrompt,
      imageBase64,
      mimeType: file.mimetype,
      maxTokens: 300,
      responseSchema: {
        type: "OBJECT",
        properties: {
          dishName: { type: "STRING" },
          normalizedName: { type: "STRING" },
          cuisine: { type: "STRING", nullable: true },
          confidence: { type: "NUMBER" },
          alternatives: {
            type: "ARRAY",
            items: { type: "STRING" }
          }
        },
        required: [
          "dishName",
          "normalizedName",
          "cuisine",
          "confidence",
          "alternatives"
        ]
      }
    });
  } else if (env.aiProvider === "openrouter") {
    content = await createOpenRouterChatCompletion({
      maxTokens: 300,
      messages: [
        { role: "system", content: dishSystemPrompt },
        {
          role: "user",
          content: [
            { type: "text", text: userPrompt },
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
    throw createError("The configured AI provider is not supported.", 500);
  }

  const result = parseRecognitionJson(content);
  const validation = dishRecognitionSchema.safeParse(result);
  if (!validation.success) {
    throw createError(
      "Food recognition provider returned an invalid dish result.",
      502
    );
  }
  return validation.data;
}

export function normalizeDishRecognition(value) {
  return dishRecognitionSchema.safeParse(value);
}
