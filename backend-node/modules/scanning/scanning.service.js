
import Scan from "./scan.model.js";

// Create a scan record
export const createScan = async (userId, data) => {
  const scan = await Scan.create({
    user: userId,
    scanType: data.scanType,
    inputValue: data.inputValue || null,
    image: data.image || null,
    result: data.result || {},
    nutrition: data.nutrition || {},
    source: data.source || "manual",
    status: data.status || "successful"
  });

  return scan;
};

// Get all scans belonging to a user
export const getUserScans = async (userId) => {
  return Scan.find({ user: userId }).sort({ createdAt: -1 });
};

// Get one scan
export const getScanById = async (userId, scanId) => {
  const scan = await Scan.findOne({
    _id: scanId,
    user: userId
  });

  if (!scan) {
    const error = new Error("Scan record not found.");
    error.statusCode = 404;
    throw error;
  }

  return scan;
};

// Delete a scan
export const deleteScan = async (userId, scanId) => {
  const scan = await Scan.findOneAndDelete({
    _id: scanId,
    user: userId
  });

  if (!scan) {
    const error = new Error("Scan record not found.");
    error.statusCode = 404;
    throw error;
  }

  return scan;
};
