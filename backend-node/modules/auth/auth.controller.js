
import * as authService from "./auth.service.js";
import { loginSchema, registerSchema } from "../../validators/auth.validator.js";

// Register a new user
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body);

    const result = await authService.registerUser({
      name,
      email,
      password
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
      data: result
    });

  } catch (error) {
    next(error);
  }
};

// Login existing user
export const login = async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const result = await authService.loginUser({
      email,
      password
    });

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result
    });

  } catch (error) {
    next(error);
  }
};

// Get authenticated user's profile
export const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        user: req.user
      }
    });

  } catch (error) {
    next(error);
  }
};
