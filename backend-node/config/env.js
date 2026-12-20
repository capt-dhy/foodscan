import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',

  mongoUri:
    process.env.MONGODB_URI ?? 'mongodb+srv://dawoodhassan0555_db_user:xmx9x2iHbuyNTllB@cluster0.xseljpt.mongodb.net/',

  jwtSecret: process.env.JWT_SECRET,

  aiProvider: process.env.AI_PROVIDER || 'openrouter',
  aiApiKey: process.env.OPENROUTER_API_KEY,
  aiModel:
    process.env.AI_MODEL || 'nvidia/nemotron-3.5-super-vl:free',
};
