import bcrypt from "bcryptjs";
import { z } from "zod";
import { env } from "../config/env";

export const passwordSchema = z
  .string()
  .min(8, "Mật khẩu tối thiểu 8 ký tự")
  .max(72, "Mật khẩu tối đa 72 ký tự")
  .refine((v) => /[A-Za-z]/.test(v), "Mật khẩu phải có ít nhất 1 chữ cái")
  .refine((v) => /\d/.test(v), "Mật khẩu phải có ít nhất 1 chữ số");

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, env.BCRYPT_ROUNDS);
}

export function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
