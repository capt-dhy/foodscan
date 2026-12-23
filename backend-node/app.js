
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";

import { env } from "./config/env.js";
import { notFound, errorHandler } from "./middleware/error.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import scanningRoutes from "./modules/scanning/scanning.routes.js";
import recognitionRoutes from "./modules/recognition/recognition.routes.js";
import nutritionRoutes from "./modules/nutrition/nutrition.routes.js";
import mealRoutes from "./modules/meals/meal.routes.js";
import historyRoutes from "./modules/history/history.routes.js";
import savedFoodRoutes from "./modules/saved-foods/savedFood.routes.js";
import feedbackRoutes from "./modules/feedback/feedback.routes.js";
import recipesRoutes from "./modules/recipes/recipes.routes.js";
import savedRecipesRoutes from "./modules/saved-recipes/savedRecipe.routes.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many authentication attempts. Please try again later."
    }
  })
);

app.use(
  "/api/recognition",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many recognition requests. Please try again later."
    }
  })
);

app.use(
  "/api/recipes",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many recipe requests. Please try again later."
    }
  })
);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "FoodScan API is running."
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);
app.use("/api/scans", scanningRoutes);
app.use("/api/recognition", recognitionRoutes);
app.use("/api/nutrition", nutritionRoutes);
app.use("/api/meals", mealRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/saved-foods", savedFoodRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/recipes", recipesRoutes);
app.use("/api/saved-recipes", savedRecipesRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
