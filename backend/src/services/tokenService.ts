import crypto from "crypto";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import prisma from "../utils/prisma";
import { UnauthorizedError } from "../utils/errors";

export interface AccessPayload {
  sub: number;
  username: string;
  role: "admin" | "user";
}

export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL as SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as unknown as AccessPayload;
    return decoded;
  } catch {
    throw new UnauthorizedError("Token không hợp lệ hoặc đã hết hạn");
  }
}

function parseDurationToMs(s: string): number {
  const m = s.match(/^(\d+)([smhd])$/);
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = Number(m[1]);
  const unit = m[2];
  const factor = unit === "s" ? 1000 : unit === "m" ? 60_000 : unit === "h" ? 3_600_000 : 86_400_000;
  return n * factor;
}

export const refreshTokenTtlMs = parseDurationToMs(env.JWT_REFRESH_TTL);

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export interface IssueRefreshOptions {
  userId: number;
  ip?: string;
  userAgent?: string;
}

export async function issueRefreshToken(opts: IssueRefreshOptions): Promise<string> {
  const raw = crypto.randomBytes(48).toString("base64url");
  const tokenHash = hashToken(raw);
  await prisma.refreshToken.create({
    data: {
      userId: opts.userId,
      tokenHash,
      expiresAt: new Date(Date.now() + refreshTokenTtlMs),
      ip: opts.ip?.slice(0, 45),
      userAgent: opts.userAgent?.slice(0, 500),
    },
  });
  return raw;
}

export async function rotateRefreshToken(
  rawToken: string,
  opts: { ip?: string; userAgent?: string },
): Promise<{ userId: number; newRawToken: string }> {
  const tokenHash = hashToken(rawToken);
  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!existing) throw new UnauthorizedError("Refresh token không hợp lệ");
  if (existing.revokedAt) {
    // Reuse detected — revoke all sessions of this user
    await prisma.refreshToken.updateMany({
      where: { userId: existing.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new UnauthorizedError("Phát hiện sử dụng lại token, đã đăng xuất tất cả phiên");
  }
  if (existing.expiresAt < new Date()) {
    throw new UnauthorizedError("Refresh token đã hết hạn");
  }

  const newRaw = crypto.randomBytes(48).toString("base64url");
  const newHash = hashToken(newRaw);
  const newRecord = await prisma.refreshToken.create({
    data: {
      userId: existing.userId,
      tokenHash: newHash,
      expiresAt: new Date(Date.now() + refreshTokenTtlMs),
      ip: opts.ip?.slice(0, 45),
      userAgent: opts.userAgent?.slice(0, 500),
    },
  });
  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: { revokedAt: new Date(), replacedById: newRecord.id },
  });
  return { userId: existing.userId, newRawToken: newRaw };
}

export async function revokeRefreshToken(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  await prisma.refreshToken
    .update({ where: { tokenHash }, data: { revokedAt: new Date() } })
    .catch(() => undefined);
}

export async function revokeAllSessions(userId: number) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
