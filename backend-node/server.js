
import app from "./app.js";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

async function startServer() {
  if (!env.jwtSecret) {
    throw new Error("JWT_SECRET is required.");
  }

  if (env.nodeEnv === "production") {
    if (env.mongoUri === "mongodb://127.0.0.1:27017/foodscan") {
      throw new Error("MONGODB_URI must be configured in production.");
    }

    if (env.aiProvider === "gemini" && !env.geminiApiKey) {
      throw new Error("GEMINI_API_KEY is required in production.");
    }

    if (env.aiProvider === "openrouter" && !env.aiApiKey) {
      throw new Error("OPENROUTER_API_KEY is required in production.");
    }

    if (!["gemini", "openrouter"].includes(env.aiProvider)) {
      throw new Error("AI_PROVIDER must be gemini or openrouter.");
    }

    if (env.recipeProvider === "themealdb" && !env.theMealDbApiKey) {
      throw new Error("THEMEALDB_API_KEY is required in production.");
    }
  }

  await connectDB();

  await new Promise((resolve, reject) => {
    const server = app.listen(env.port);
    server.once("listening", () => resolve(server));
    server.once("error", reject);
  });

  console.log(`FoodScan API listening on port ${env.port}.`);
}

startServer().catch(async (error) => {
  const reason = error.code
    ? `${error.name || "Error"}/${error.code}`
    : error.name || "Error";
  console.error(`FoodScan startup failed (${reason}).`);
  try {
    await mongoose.disconnect();
  } catch (disconnectError) {
    console.error(
      `MongoDB cleanup failed (${disconnectError.name || "Error"}).`
    );
  }
  process.exitCode = 1;
});
