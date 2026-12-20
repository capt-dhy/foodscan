
import * as userService from "./user.service.js";
import { updateProfileSchema } from "../../validators/auth.validator.js";
import { uploadImage as storeImage } from "../../services/cloudinary.service.js";

// Get all users
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await userService.getAllUsers();

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// Get user by ID
export const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// Update own profile
export const updateUser = async (req, res, next) => {
  try {
    const updates =
      req.file && Object.keys(req.body).length === 0
        ? {}
        : updateProfileSchema.parse(req.body);

    if (req.file) {
      const image = await storeImage(req.file, "foodscan/profiles");
      updates.profileImage = image.url;
    }

    const user = await userService.updateUser(req.user.id, updates);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// Delete own account
export const deleteUser = async (req, res, next) => {
  try {
    await userService.deleteUser(req.user.id);

    res.status(200).json({
      success: true,
      message: "Account deleted successfully."
    });
  } catch (error) {
    next(error);
  }
};
