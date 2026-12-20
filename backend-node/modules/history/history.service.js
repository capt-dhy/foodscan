
import Scan from "../scanning/scan.model.js";
import Meal from "../meals/meal.model.js";

// Get user's complete scan and meal history
export const getUserHistory = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  const fetchLimit = page * limit;

  // Fetch scans and meals
  const [scans, meals, totalScans, totalMeals] = await Promise.all([
    Scan.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(fetchLimit)
      .lean(),

    Meal.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(fetchLimit)
      .lean(),

    Scan.countDocuments({ user: userId }),

    Meal.countDocuments({ user: userId })
  ]);

  // Identify record types
  const history = [
    ...scans.map((scan) => ({
      ...scan,
      recordType: "scan"
    })),

    ...meals.map((meal) => ({
      ...meal,
      recordType: "meal"
    }))
  ];

  // Sort by latest activity
  history.sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  // Apply pagination
  const paginatedHistory = history.slice(skip, skip + limit);

  return {
    history: paginatedHistory,
    pagination: {
      page,
      limit,
      totalRecords: totalScans + totalMeals,
      totalPages: Math.ceil((totalScans + totalMeals) / limit)
    }
  };
};

// Get one history record
export const getHistoryItem = async (userId, recordId, type) => {
  let record;

  if (type === "scan") {
    record = await Scan.findOne({
      _id: recordId,
      user: userId
    }).lean();
  } else if (type === "meal") {
    record = await Meal.findOne({
      _id: recordId,
      user: userId
    }).lean();
  } else {
    const error = new Error("Invalid history record type.");
    error.statusCode = 400;
    throw error;
  }

  if (!record) {
    const error = new Error("History record not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    ...record,
    recordType: type
  };
};
