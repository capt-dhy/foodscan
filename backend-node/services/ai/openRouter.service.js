import "dotenv/config";
import axios from "axios";
import { env } from "../../config/env.js";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const REQUEST_TIMEOUT_MS = 30_000;

const client = axios.create({
  baseURL: OPENROUTER_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  maxBodyLength: 12 * 1024 * 1024,
  maxContentLength: 1024 * 1024
});

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

function extractTextContent(content) {
  if (typeof content === "string" && content.length > 0) {
    return content;
  }

  if (Array.isArray(content)) {
    const text = content
      .filter((part) => part && part.type === "text" && typeof part.text === "string")
      .map((part) => part.text)
      .join("");

    if (text.length > 0) {
      return text;
    }
  }

  throw createError(
    "OpenRouter returned an empty or invalid response.",
    502
  );
}

export async function createOpenRouterChatCompletion({
  messages,
  model = env.aiModel,
  maxTokens = 500
}) {
  const apiKey = env.aiApiKey;
  if (!apiKey) {
    throw createError(
      "AI recognition is not configured. Set the OPENROUTER_API_KEY environment variable.",
      500
    );
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    throw createError("OpenRouter request messages are required.", 500);
  }

  let response;
  try {
    response = await client.post(
      "/chat/completions",
      {
        model,
        messages,
        max_tokens: maxTokens
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...(process.env.OPENROUTER_HTTP_REFERER
            ? { "HTTP-Referer": process.env.OPENROUTER_HTTP_REFERER }
            : {}),
          ...(process.env.OPENROUTER_APP_NAME
            ? { "X-Title": process.env.OPENROUTER_APP_NAME }
            : {})
        }
      }
    );
  } catch (error) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw createError("OpenRouter request timed out.", 504);
    }

    throw createError("OpenRouter request failed.", 502);
  }

  const content = response.data?.choices?.[0]?.message?.content;
  return extractTextContent(content);
}
