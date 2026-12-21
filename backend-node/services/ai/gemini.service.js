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

export function extractGeminiTextContent(response) {
  const parts = response?.data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    throw createError("Gemini returned an empty or invalid response.", 502);
  }

  const text = parts
    .filter((part) => typeof part?.text === "string")
    .map((part) => part.text)
    .join("");

  if (!text) {
    throw createError("Gemini returned an empty or invalid response.", 502);
  }

  return text;
}

function getUserAndSystemParts(messages) {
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

  if (!userMessage) {
    throw createError("Gemini request messages are required.", 500);
  }

  const parts = [];
  if (typeof userMessage.content === "string") {
    parts.push({ text: userMessage.content });
  } else if (Array.isArray(userMessage.content)) {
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

  return { systemText, parts };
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

  const { systemText, parts } = getUserAndSystemParts(messages);
  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      maxOutputTokens: maxTokens,
      responseMimeType: "application/json"
    },
    ...(systemText
      ? { systemInstruction: { parts: [{ text: systemText }] } }
      : {})
  };

  let response;
  try {
    response = await client.post(
      `/models/${encodeURIComponent(model)}:generateContent`,
      body,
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
