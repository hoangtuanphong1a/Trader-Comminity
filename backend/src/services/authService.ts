import prisma from "../utils/prisma";
import { env } from "../config/env";
import {
  AppError,
  ForbiddenError,
  LockedError,
  UnauthorizedError,
  BadRequestError,
} from "../utils/errors";
import { comparePassword, hashPassword, passwordSchema } from "./passwordService";
import {
  signAccessToken,
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllSessions,
} from "./tokenService";
import { recordLoginAttempt, countRecentFailures } from "./loginAttemptService";
import { recordAudit } from "./auditService";
import {
  generateTwoFactorSetup,
  verifyTwoFactorCode,
  TwoFactorSetup,
} from "./twoFactorService";
import { saveAvatar, type UploadedFile } from "./uploadService";

export interface LoginCtx {
  username: string;
  password: string;
  twoFactorCode?: string;
  ip?: string;
  userAgent?: string;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    fullName: string;
    username: string;
    role: "admin" | "user";
    mustChangePassword: boolean;
    twoFactorEnabled: boolean;
  };
}

export async function login(ctx: LoginCtx): Promise<LoginResult> {
  const failuresBefore = await countRecentFailures(ctx.username);
  if (failuresBefore >= env.LOGIN_LOCKOUT_THRESHOLD) {
    await recordLoginAttempt(ctx, false, "rate_locked");
    throw new LockedError(
      `Tài khoản tạm khóa do nhập sai quá ${env.LOGIN_LOCKOUT_THRESHOLD} lần. Vui lòng thử lại sau ${env.LOGIN_LOCKOUT_DURATION_MIN} phút`,
    );
  }

  const user = await prisma.user.findFirst({
    where: { username: ctx.username, deletedAt: null },
  });

  if (!user) {
    await recordLoginAttempt(ctx, false, "user_not_found");
    throw new UnauthorizedError("Sai username hoặc mật khẩu");
  }

  if (!user.isActive) {
    await recordLoginAttempt(ctx, false, "inactive");
    throw new ForbiddenError("Tài khoản đã bị khóa");
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await recordLoginAttempt(ctx, false, "locked_until");
    throw new LockedError("Tài khoản đang bị tạm khóa, vui lòng thử lại sau");
  }

  const ok = await comparePassword(ctx.password, user.password);
  if (!ok) {
    await recordLoginAttempt(ctx, false, "bad_password");
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: { increment: 1 } },
    });
    throw new UnauthorizedError("Sai username hoặc mật khẩu");
  }

  if (user.twoFactorEnabled) {
    if (!ctx.twoFactorCode) {
      await recordLoginAttempt(ctx, false, "2fa_required");
      throw new AppError(401, "TWO_FACTOR_REQUIRED", "Cần mã 2FA để đăng nhập");
    }
    if (!user.twoFactorSecret || !verifyTwoFactorCode(user.twoFactorSecret, ctx.twoFactorCode)) {
      await recordLoginAttempt(ctx, false, "2fa_invalid");
      throw new UnauthorizedError("Mã 2FA không đúng");
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginCount: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    },
  });
  await recordLoginAttempt(ctx, true);

  const accessToken = signAccessToken({
    sub: user.id,
    username: user.username,
    role: user.role as "admin" | "user",
  });
  const refreshToken = await issueRefreshToken({
    userId: user.id,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });

  await recordAudit({
    actorId: user.id,
    action: "auth.login",
    targetType: "user",
    targetId: user.id,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      fullName: user.fullName,
      username: user.username,
      role: user.role as "admin" | "user",
      mustChangePassword: user.mustChangePassword,
      twoFactorEnabled: user.twoFactorEnabled,
    },
  };
}

export async function refresh(
  rawRefreshToken: string,
  ctx: { ip?: string; userAgent?: string },
): Promise<{ accessToken: string; refreshToken: string }> {
  const { userId, newRawToken } = await rotateRefreshToken(rawRefreshToken, ctx);
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null, isActive: true },
    select: { id: true, username: true, role: true },
  });
  if (!user) throw new UnauthorizedError("Tài khoản không khả dụng");
  const accessToken = signAccessToken({
    sub: user.id,
    username: user.username,
    role: user.role as "admin" | "user",
  });
  return { accessToken, refreshToken: newRawToken };
}

export async function logout(
  rawRefreshToken: string | undefined,
  actorId?: number,
  ctx?: { ip?: string; userAgent?: string },
) {
  if (rawRefreshToken) await revokeRefreshToken(rawRefreshToken);
  if (actorId) {
    await recordAudit({
      actorId,
      action: "auth.logout",
      targetType: "user",
      targetId: actorId,
      ip: ctx?.ip,
      userAgent: ctx?.userAgent,
    });
  }
}

export async function changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
  ctx?: { ip?: string; userAgent?: string },
) {
  const parsed = passwordSchema.safeParse(newPassword);
  if (!parsed.success) {
    throw new BadRequestError(parsed.error.issues[0]?.message ?? "Mật khẩu mới không hợp lệ");
  }
  const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!user) throw new UnauthorizedError("Tài khoản không khả dụng");
  const ok = await comparePassword(currentPassword, user.password);
  if (!ok) throw new UnauthorizedError("Mật khẩu hiện tại không đúng");
  const hash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hash, mustChangePassword: false },
  });
  await revokeAllSessions(userId);
  await recordAudit({
    actorId: userId,
    action: "auth.change_password",
    targetType: "user",
    targetId: userId,
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });
}

export async function getMe(userId: number) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      fullName: true,
      username: true,
      phone: true,
      email: true,
      avatarUrl: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      twoFactorEnabled: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });
  if (!user) throw new UnauthorizedError("Tài khoản không khả dụng");
  return user;
}

export async function updateProfile(
  userId: number,
  input: { fullName?: string; phone?: string; email?: string; avatarUrl?: string },
  ctx?: { ip?: string; userAgent?: string },
) {
  const existing = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!existing) throw new UnauthorizedError("Tài khoản không khả dụng");

  const data: {
    fullName?: string;
    phone?: string | null;
    email?: string | null;
    avatarUrl?: string | null;
  } = {};
  if (input.fullName !== undefined) data.fullName = input.fullName;
  if (input.phone !== undefined) data.phone = input.phone === "" ? null : input.phone;
  if (input.email !== undefined) data.email = input.email === "" ? null : input.email;
  if (input.avatarUrl !== undefined) data.avatarUrl = input.avatarUrl === "" ? null : input.avatarUrl;

  await prisma.user.update({ where: { id: userId }, data });
  await recordAudit({
    actorId: userId,
    action: "auth.update_profile",
    targetType: "user",
    targetId: userId,
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });
  return getMe(userId);
}

/** Saves an uploaded image as the user's avatar (square webp) and persists the URL. */
export async function setAvatar(
  userId: number,
  file: UploadedFile,
  ctx?: { ip?: string; userAgent?: string },
) {
  const existing = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!existing) throw new UnauthorizedError("Tài khoản không khả dụng");
  const { url } = await saveAvatar(file);
  await prisma.user.update({ where: { id: userId }, data: { avatarUrl: url } });
  await recordAudit({
    actorId: userId,
    action: "auth.update_avatar",
    targetType: "user",
    targetId: userId,
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });
  return getMe(userId);
}

export async function setupTwoFactor(userId: number): Promise<TwoFactorSetup> {
  const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!user) throw new UnauthorizedError("Tài khoản không khả dụng");
  const setup = await generateTwoFactorSetup(user.username);
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorSecret: setup.secret, twoFactorEnabled: false },
  });
  return setup;
}

export async function activateTwoFactor(
  userId: number,
  code: string,
  ctx?: { ip?: string; userAgent?: string },
) {
  const user = await prisma.user.findFirst({ where: { id: userId, deletedAt: null } });
  if (!user || !user.twoFactorSecret) throw new BadRequestError("Chưa cấu hình 2FA");
  if (!verifyTwoFactorCode(user.twoFactorSecret, code)) {
    throw new BadRequestError("Mã 2FA không đúng");
  }
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: true },
  });
  await recordAudit({
    actorId: userId,
    action: "auth.2fa_enabled",
    targetType: "user",
    targetId: userId,
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });
}

export async function disableTwoFactor(
  userId: number,
  ctx?: { ip?: string; userAgent?: string },
) {
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorEnabled: false, twoFactorSecret: null },
  });
  await recordAudit({
    actorId: userId,
    action: "auth.2fa_disabled",
    targetType: "user",
    targetId: userId,
    ip: ctx?.ip,
    userAgent: ctx?.userAgent,
  });
}
