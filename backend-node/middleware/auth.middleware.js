
import jwt from "jsonwebtoken";
import User from "../modules/users/user.model.js";
import { env } from "../config/env.js";

export const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in."
      });
    }

    // Extract token
    const token = authHeader.split(" ")[1];

    // Verify token
    if (!env.jwtSecret) {
      const error = new Error("Authentication is not configured.");
      error.statusCode = 500;
      throw error;
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const userId = decoded.sub || decoded.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
    }

    // Attach authenticated user information
    req.user = {
      id: userId,
      email: decoded.email
    };

    next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Your session has expired. Please log in again."
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
    }

    next(error);
  }
};

export const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("role isActive");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in."
      });
    }

    if (user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Administrator access is required."
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};
