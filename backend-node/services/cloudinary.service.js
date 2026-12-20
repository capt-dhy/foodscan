import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const imageSignatures = {
  "image/jpeg": (buffer) =>
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff,
  "image/png": (buffer) =>
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    ),
  "image/webp": (buffer) =>
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
};

cloudinary.config({
  cloud_name: env.cloudinaryCloudName,
  api_key: env.cloudinaryApiKey,
  api_secret: env.cloudinaryApiSecret,
  secure: true
});

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export function assertCloudinaryConfigured() {
  if (!env.cloudinaryCloudName || !env.cloudinaryApiKey || !env.cloudinaryApiSecret) {
    throw createError(
      "Image storage is not configured. Set the Cloudinary environment variables.",
      500
    );
  }
}

export async function uploadImage(file, folder) {
  assertCloudinaryConfigured();

  if (
    !file ||
    !Buffer.isBuffer(file.buffer) ||
    file.buffer.length === 0 ||
    !allowedTypes.has(file.mimetype) ||
    !imageSignatures[file.mimetype](file.buffer)
  ) {
    throw createError("A valid JPEG, PNG, or WEBP image is required.", 400);
  }

  if (file.buffer.length > MAX_IMAGE_BYTES) {
    throw createError("The uploaded image must not exceed 8 MB.", 413);
  }

  try {
    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image"
        },
        (error, uploadedAsset) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(uploadedAsset);
        }
      );

      uploadStream.end(file.buffer);
    });

    if (!result?.secure_url || !result.public_id) {
      throw new Error("Cloudinary returned an invalid upload result.");
    }

    return {
      url: result.secure_url,
      publicId: result.public_id
    };
  } catch {
    throw createError("Image upload failed. Please try again.", 502);
  }
}
