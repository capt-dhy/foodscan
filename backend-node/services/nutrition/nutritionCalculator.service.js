
const nutritionFields = [
  "calories",
  "protein",
  "carbohydrates",
  "fat",
  "sugar",
  "fiber",
  "sodium"
];

export const calculateNutrition = (items) => {
  const totals = Object.fromEntries(
    nutritionFields.map((field) => [field, 0])
  );

  for (const item of items) {
    const servingSize = Number(item.servingSize || 100);
    const referenceSize = Number(item.referenceSize || 100);

    if (
      !Number.isFinite(servingSize) ||
      !Number.isFinite(referenceSize) ||
      servingSize <= 0 ||
      referenceSize <= 0
    ) {
      const error = new Error("Invalid serving size.");
      error.statusCode = 400;
      throw error;
    }

    const multiplier = servingSize / referenceSize;

    for (const field of nutritionFields) {
      const value = Number(item.nutrition?.[field] || 0);

      if (!Number.isFinite(value) || value < 0) {
        const error = new Error(`Invalid nutrition value: ${field}.`);
        error.statusCode = 400;
        throw error;
      }

      totals[field] += value * multiplier;
    }
  }

  // Round results to two decimal places
  for (const field of nutritionFields) {
    totals[field] = Number(totals[field].toFixed(2));
  }

  return {
    itemCount: items.length,
    totalNutrition: totals
  };
};
