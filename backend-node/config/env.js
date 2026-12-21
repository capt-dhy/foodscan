import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',

  mongoUri:
    process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/foodscan',

  jwtSecret: process.env.JWT_SECRET,

  aiProvider: (
    process.env.AI_PROVIDER ||
    (process.env.GEMINI_API_KEY && !process.env.OPENROUTER_API_KEY
      ? 'gemini'
      : 'openrouter')
  ).toLowerCase(),
  aiApiKey: process.env.OPENROUTER_API_KEY,
  aiModel:
    process.env.AI_MODEL || 'nvidia/nemotron-3.5-super-vl:free',
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',

  recipeProvider: process.env.RECIPE_PROVIDER || 'themealdb',
  theMealDbApiKey: process.env.THEMEALDB_API_KEY,

  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
};
