
import multer from "multer";

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
  if (!allowedTypes.includes(file.mimetype)) {
    const error = new Error(
      "Only JPG, PNG and WEBP images are allowed."
    );

    error.statusCode = 400;

    return callback(error);
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 8 * 1024 * 1024, // 8MB
    files: 1
  }
});

const uploadSingleImage = upload.single("image");

export const uploadImage = (req, res, next) => {
  uploadSingleImage(req, res, (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        error.statusCode = 413;
        error.message = "The uploaded image must not exceed 8 MB.";
      }
      next(error);
      return;
    }

    if (!req.is("multipart/form-data") || req.body.data === undefined) {
      next();
      return;
    }

    try {
      const payload = JSON.parse(req.body.data);
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new Error("Multipart data must be a JSON object.");
      }

      req.body = { ...req.body, ...payload };
      delete req.body.data;
      next();
    } catch {
      const parseError = new Error("Multipart data must contain valid JSON.");
      parseError.statusCode = 400;
      next(parseError);
    }
  });
};
