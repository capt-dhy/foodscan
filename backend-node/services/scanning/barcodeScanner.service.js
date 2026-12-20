
import * as foodLookup from "../food-database/foodLookup.service.js";

// Scan product using barcode
export const scanBarcode = async (barcode) => {
  if (!barcode || !String(barcode).trim()) {
    const error = new Error("Barcode is required.");
    error.statusCode = 400;
    throw error;
  }

  const product = await foodLookup.getFoodByBarcode(
    String(barcode).trim()
  );

  if (!product) {
    return {
      found: false,
      message: "Product not found in the food database.",
      barcode
    };
  }

  return {
    found: true,
    message: "Product found successfully.",
    product
  };
};
