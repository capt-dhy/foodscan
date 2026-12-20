
import { Router } from "express";

import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
} from "./user.controller.js";

import { protect, requireAdmin } from "../../middleware/auth.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";

const router = Router();

// All user routes require authentication
router.use(protect);

router.get("/", requireAdmin, getAllUsers);

router.get("/:id", requireAdmin, getUserById);

// Update authenticated user's profile
router.patch("/profile", uploadImage, updateUser);

// Delete authenticated user's account
router.delete("/profile", deleteUser);

export default router;
