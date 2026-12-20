
import { Router } from "express";

import {
  getUserHistory,
  getHistoryItem
} from "./history.controller.js";

import { protect } from "../../middleware/auth.middleware.js";

const router = Router();

// All history routes require authentication
router.use(protect);

// Get user's complete history
router.get("/", getUserHistory);

// Get one history record
router.get("/:type/:id", getHistoryItem);

export default router;
