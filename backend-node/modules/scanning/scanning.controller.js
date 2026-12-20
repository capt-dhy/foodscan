import { createScanSchema } from "../../validators/scan.validator.js";
import * as scanningService from "./scanning.service.js";
import * as barcodeScanner from "../../services/scanning/barcodeScanner.service.js";
import { uploadImage as storeImage } from "../../services/cloudinary.service.js";

export const scanBarcode = async (req, res, next) => {
  try {
    const result = await barcodeScanner.scanBarcode(req.params.barcode);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// Create scan
export const createScan = async (req, res, next) => {
  try {
    const validatedData = createScanSchema.parse(req.body);
    if (req.file) {
      const image = await storeImage(req.file, "foodscan/scans");
      validatedData.image = image.url;
    }

    const scan = await scanningService.createScan(
      req.user.id,
      validatedData
    );

    res.status(201).json({
      success: true,
      message: "Scan created successfully.",
      data: scan
    });
  } catch (error) {
    next(error);
  }
};

// Get user's scans
export const getUserScans = async (req, res, next) => {
  try {
    const scans = await scanningService.getUserScans(req.user.id);

    res.status(200).json({
      success: true,
      count: scans.length,
      data: scans
    });
  } catch (error) {
    next(error);
  }
};

// Get one scan
export const getScanById = async (req, res, next) => {
  try {
    const scan = await scanningService.getScanById(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: scan
    });
  } catch (error) {
    next(error);
  }
};

// Delete scan
export const deleteScan = async (req, res, next) => {
  try {
    await scanningService.deleteScan(
      req.user.id,
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: "Scan deleted successfully."
    });
  } catch (error) {
    next(error);
  }
};
