import { z } from "zod";
import { passwordSchema } from "../services/passwordService";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username không được để trống").max(50),
  password: z.string().min(1, "Password không được để trống").max(72),
  twoFactorCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Mã 2FA phải gồm 6 chữ số")
    .optional(),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mật khẩu hiện tại không được để trống").max(72),
  newPassword: passwordSchema,
});

export const twoFactorActivateSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Mã 2FA phải gồm 6 chữ số"),
});

// Self-service profile edit. Username & role are intentionally NOT editable here.
export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Họ tên không được để trống").max(100).optional(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  email: z.string().trim().email("Email không hợp lệ").max(100).optional().or(z.literal("")),
  avatarUrl: z.string().trim().max(500).optional().or(z.literal("")),
});
