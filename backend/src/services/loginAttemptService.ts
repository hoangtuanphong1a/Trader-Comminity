import prisma from "../utils/prisma";
import { env } from "../config/env";

export interface AttemptCtx {
  username: string;
  ip?: string;
  userAgent?: string;
}

export async function recordLoginAttempt(
  ctx: AttemptCtx,
  success: boolean,
  reason?: string,
): Promise<void> {
  await prisma.loginAttempt
    .create({
      data: {
        username: ctx.username.slice(0, 50),
        ip: ctx.ip?.slice(0, 45),
        userAgent: ctx.userAgent?.slice(0, 500),
        success,
        reason,
      },
    })
    .catch(() => undefined);
}

export async function countRecentFailures(username: string): Promise<number> {
  const since = new Date(Date.now() - env.LOGIN_LOCKOUT_WINDOW_MIN * 60_000);
  return prisma.loginAttempt.count({
    where: { username, success: false, createdAt: { gte: since } },
  });
}
