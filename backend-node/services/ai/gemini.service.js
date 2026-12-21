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

export function extractGeminiTextContent(response) {
  const parts = response?.data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    throw createError("Gemini returned an empty or invalid response.", 502);
  }

  const text = parts
    .filter((part) => typeof part?.text === "string")
    .map((part) => part.text)
    .join("");

  if (!text.trim()) {
    throw createError("Gemini returned an empty or invalid response.", 502);
  }

  return stripCodeFences(text);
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

  return extractGeminiTextContent(response);
}

export async function createGeminiChatCompletion({
  messages,
  model = env.geminiModel,
  maxTokens = 500
}) {
  if (!env.geminiApiKey) {
    throw createError(
      "AI recognition is not configured. Set the GEMINI_API_KEY environment variable.",
      500
    );
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    throw createError("Gemini request messages are required.", 500);
  }

  const systemText = messages
    .filter((message) => message.role === "system")
    .map((message) =>
      typeof message.content === "string" ? message.content : ""
    )
    .filter(Boolean)
    .join("\n");

  const userMessage = [...messages]
    .reverse()
    .find((message) => message.role === "user");
  const parts = [];

  if (typeof userMessage?.content === "string") {
    parts.push({ text: userMessage.content });
  } else if (Array.isArray(userMessage?.content)) {
    for (const item of userMessage.content) {
      if (item?.type === "text" && typeof item.text === "string") {
        parts.push({ text: item.text });
      } else if (
        item?.type === "image_url" &&
        typeof item.image_url?.url === "string"
      ) {
        const match = item.image_url.url.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          parts.push({
            inlineData: {
              mimeType: match[1],
              data: match[2]
            }
          });
        }
      }
    }
  }

  if (parts.length === 0) {
    throw createError("Gemini request messages are required.", 500);
  }

  let response;
  try {
    response = await client.post(
      `/models/${encodeURIComponent(model)}:generateContent`,
      {
        ...(systemText
          ? { systemInstruction: { parts: [{ text: systemText }] } }
          : {}),
        contents: [{ role: "user", parts }],
        generationConfig: {
          maxOutputTokens: maxTokens,
          responseMimeType: "application/json"
        }
      },
      {
        headers: {
          "x-goog-api-key": env.geminiApiKey,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("Gemini request timed out.", 504);
    }
    throw createError("Gemini request failed.", 502);
  }

  return extractGeminiTextContent(response);
}
