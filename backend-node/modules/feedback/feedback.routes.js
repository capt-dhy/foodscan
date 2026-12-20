
import { Router } from "express";

import {
  createFeedback,
  getMyFeedback
} from "./feedback.controller.js";

import { protect } from "../../middleware/auth.middleware.js";

const router = Router();

// Submit feedback (authenticated users)
router.post("/", protect, createFeedback);

// Get my feedback
router.get("/my", protect, getMyFeedback);

export default router;
