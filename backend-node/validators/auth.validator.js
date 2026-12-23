import { z } from "zod";

const nameSchema = z
  .string()
  .trim()
  .min(1, "Name is required.")
  .max(100, "Name must be 100 characters or fewer.");

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please provide a valid email address.");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.");

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.")
});

export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    email: emailSchema.optional(),
    profileImage: z.string().trim().nullable().optional(),
    cuisinePreferences: z.array(z.string().trim().min(1).max(50)).max(15).optional()
  })
  .refine(
    (profile) => Object.values(profile).some((value) => value !== undefined),
    "At least one profile field must be provided."
  );

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: passwordSchema
  })
  .refine(
    ({ currentPassword, newPassword }) => currentPassword !== newPassword,
    {
      path: ["newPassword"],
      message: "New password must be different from the current password."
    }
  );
