import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/foodscan',
  jwtSecret: process.env.JWT_SECRET,
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  recipeProvider: process.env.RECIPE_PROVIDER || 'multi',
  recipeMultiProvider: process.env.RECIPE_MULTI_PROVIDER !== 'false',
  recipeProviderTimeoutMs: Number(process.env.RECIPE_PROVIDER_TIMEOUT_MS) || 10_000,
  recipeCacheTtlMs: Number(process.env.RECIPE_CACHE_TTL_MS) || 5 * 60_000,
  recipeMaxConcurrentProviders: Math.max(1, Number(process.env.RECIPE_MAX_CONCURRENT_PROVIDERS) || 3),
  theMealDbApiKey: process.env.THEMEALDB_API_KEY,
  themealdbEnabled: process.env.THEMEALDB_ENABLED !== 'false',
  forkueEnabled: process.env.FORKUE_ENABLED !== 'false',
  foodashiApiKey: process.env.FOODASHI_API_KEY || '',
  foodashiEnabled: process.env.FOODASHI_ENABLED !== 'false',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
};
