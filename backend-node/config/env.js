import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',

  mongoUri:
    process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/foodscan',

  jwtSecret: process.env.JWT_SECRET,

  aiProvider: process.env.AI_PROVIDER || 'openrouter',
  aiApiKey: process.env.OPENROUTER_API_KEY,
  aiModel:
    process.env.AI_MODEL || 'nvidia/nemotron-3.5-super-vl:free',

  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
};
