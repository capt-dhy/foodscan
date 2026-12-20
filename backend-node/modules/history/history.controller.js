
import * as historyService from "./history.service.js";

// Get user's complete history
export const getUserHistory = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const result = await historyService.getUserHistory(
      req.user.id,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      message: "History retrieved successfully.",
      data: result.history,
      pagination: result.pagination
    });

  } catch (error) {
    next(error);
  }
};

// Get one history record
export const getHistoryItem = async (req, res, next) => {
  try {
    const { type, id } = req.params;

    const record = await historyService.getHistoryItem(
      req.user.id,
      id,
      type
    );

    res.status(200).json({
      success: true,
      message: "History record retrieved successfully.",
      data: record
    });

  } catch (error) {
    next(error);
  }
};
