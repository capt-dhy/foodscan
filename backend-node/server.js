
import app from "./app.js";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

async function startServer() {
  if (!env.jwtSecret) {
    throw new Error("JWT_SECRET is required.");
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
