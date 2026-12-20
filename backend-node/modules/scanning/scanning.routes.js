
import { Router } from "express";

import {
  createScan,
  scanBarcode,
  getUserScans,
  getScanById,
  deleteScan
} from "./scanning.controller.js";

import { protect } from "../../middleware/auth.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";

const router = Router();

router.use(protect);

// Save a scan
router.post("/", uploadImage, createScan);

// Look up a product by barcode
router.get("/barcode/:barcode", scanBarcode);

// Get all user's scans
router.get("/", getUserScans);

// Get a specific scan
router.get("/:id", getScanById);

// Delete a scan
router.delete("/:id", deleteScan);

export default router;
