import "dotenv/config";
import axios from "axios";
import { env } from "../../config/env.js";

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const REQUEST_TIMEOUT_MS = 30_000;

const client = axios.create({
  baseURL: GEMINI_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  maxBodyLength: 12 * 1024 * 1024,
  maxContentLength: 1024 * 1024
});

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

function stripCodeFences(text) {
  const trimmed = String(text || "").trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function createGeminiVisionCompletion({
  systemPrompt,
  userPrompt,
  imageBase64,
  mimeType,
  responseSchema,
  model = env.geminiModel,
  maxTokens = 800
}) {
  const apiKey = env.geminiApiKey;
  if (!apiKey) {
    throw createError(
      "AI recognition is not configured. Set the GEMINI_API_KEY environment variable.",
      500
    );
  }

  let response;
  try {
    response = await client.post(
      `/models/${encodeURIComponent(model)}:generateContent`,
      {
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: "user",
            parts: [
              { text: userPrompt },
              {
                inlineData: {
                  mimeType,
                  data: imageBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json",
          ...(responseSchema ? { responseSchema } : {}),
          maxOutputTokens: maxTokens
        }
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        }
      }
    );
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Gemini request timed out.", 504);
    }

    throw createError("Gemini request failed.", 502);
  }

  const parts = response.data?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts)
    ? parts
        .filter((part) => typeof part?.text === "string")
        .map((part) => part.text)
        .join("")
    : "";

  if (!text.trim()) {
    throw createError("Gemini returned an empty or invalid response.", 502);
  }

  return stripCodeFences(text);
}
