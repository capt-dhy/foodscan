
import { env } from "../config/env.js";

export const notFound = (req, res, next) => {
  const error = new Error(
    `Route not found: ${req.originalUrl}`
  );

  error.statusCode = 404;

  next(error);
};

export const errorHandler = (error, req, res, next) => {
  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || "Internal server error";

  // MongoDB duplicate field error
  if (error.code === 11000) {
    statusCode = 409;
    message = "This record already exists.";
  }

  // Mongoose validation error
  if (error.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(error.errors)
      .map((item) => item.message)
      .join(", ");
  }

  // Invalid MongoDB ObjectId
  if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource identifier.";
  }

  // Invalid JSON request body
  if (error instanceof SyntaxError && error.status === 400) {
    statusCode = 400;
    message = "Invalid JSON request body.";
  }

  // Zod validation error
  if (error.name === "ZodError") {
    statusCode = 400;
    message = "Request validation failed.";

    return res.status(statusCode).json({
      success: false,
      message,
      errors: error.issues.map(({ code, path, message: issueMessage }) => ({
        code,
        path,
        message: issueMessage
      }))
    });
  }

  // Multer upload errors
  if (error.name === "MulterError") {
    statusCode = 400;
    message = error.message;
  }

  // Log unexpected server errors
  if (statusCode >= 500) {
    console.error(error);
    message = "Something went wrong on the server.";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(env.nodeEnv === "development" && {
      stack: error.stack
    })
  });
};
