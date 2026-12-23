
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../users/user.model.js";
import { env } from "../../config/env.js";

// Generate authentication token
const generateToken = (user) => {
  return jwt.sign(
    {
      email: user.email
    },
    env.jwtSecret,
    {
      subject: user._id.toString(),
      expiresIn: "7d"
    }
  );
};

// Register user
export const registerUser = async ({ name, email, password }) => {
  // Check if email already exists
  const existingUser = await User.findOne({
    email: email.toLowerCase()
  });

  if (existingUser) {
    const error = new Error("Email is already registered.");
    error.statusCode = 409;
    throw error;
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  // Create user
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password: hashedPassword
  });

  // Generate token
  const token = generateToken(user);

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      cuisinePreferences: user.cuisinePreferences || []
    },
    token
  };
};

// Login user
export const loginUser = async ({ email, password }) => {
  // Find user
  const user = await User.findOne({
    email: email.toLowerCase()
  }).select("+password");

  if (!user || !user.isActive) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  // Compare passwords
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  // Generate token
  const token = generateToken(user);

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      cuisinePreferences: user.cuisinePreferences || []
    },
    token
  };
};
