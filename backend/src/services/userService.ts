import prisma from "../utils/prisma";
import { Prisma } from "@prisma/client";
import { hashPassword } from "./passwordService";
import { recordAudit } from "./auditService";
import { revokeAllSessions } from "./tokenService";
import { sendWelcomeEmail } from "./emailService";
import { logger } from "../utils/logger";
import { ConflictError, NotFoundError } from "../utils/errors";

const userSelect = {
  id: true,
  fullName: true,
  username: true,
  phone: true,
  email: true,
  role: true,
  isActive: true,
  mustChangePassword: true,
  twoFactorEnabled: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export interface ListUsersParams {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: "admin" | "user";
  isActive?: boolean;
}

export async function listUsers(params: ListUsersParams) {
  const page = params.page ?? 1;
  const pageSize = Math.min(params.pageSize ?? 20, 100);
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(params.role ? { role: params.role } : {}),
    ...(typeof params.isActive === "boolean" ? { isActive: params.isActive } : {}),
    ...(params.search
      ? {
          OR: [
            { fullName: { contains: params.search } },
            { username: { contains: params.search } },
            { email: { contains: params.search } },
            { phone: { contains: params.search } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    items,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  };
}

export interface CreateUserInput {
  fullName: string;
  username: string;
  password: string;
  phone?: string;
  email?: string;
  role?: "admin" | "user";
}

export interface AuditCtx {
  actorId: number;
  ip?: string;
  userAgent?: string;
}

export async function createUser(input: CreateUserInput, ctx: AuditCtx) {
  const existing = await prisma.user.findUnique({ where: { username: input.username } });
  if (existing) throw new ConflictError("Username đã tồn tại");
  const hashed = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      username: input.username,
      password: hashed,
      phone: input.phone,
      email: input.email,
      role: input.role ?? "user",
      mustChangePassword: true,
    },
    select: userSelect,
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.user.create",
    targetType: "user",
    targetId: user.id,
    metadata: { username: user.username, role: user.role },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });

  // Fire-and-forget welcome email (don't block admin response)
  if (user.email) {
    sendWelcomeEmail({
      to: user.email,
      fullName: user.fullName,
      username: user.username,
      password: input.password,
    }).catch((err) => logger.error({ err, userId: user.id }, "Welcome email failed"));
  }

  return user;
}

export interface UpdateUserInput {
  fullName?: string;
  phone?: string;
  email?: string;
  isActive?: boolean;
}

export async function updateUser(id: number, input: UpdateUserInput, ctx: AuditCtx) {
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) throw new NotFoundError("Không tìm thấy người dùng");
  const updated = await prisma.user.update({ where: { id }, data: input, select: userSelect });
  // Deactivating a user must also kill their live sessions.
  if (input.isActive === false) await revokeAllSessions(id);
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.user.update",
    targetType: "user",
    targetId: id,
    metadata: input as Record<string, unknown>,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return updated;
}

export async function resetPassword(id: number, newPassword: string, ctx: AuditCtx) {
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) throw new NotFoundError("Không tìm thấy người dùng");
  const hashed = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id },
    data: { password: hashed, mustChangePassword: true },
  });
  await revokeAllSessions(id);
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.user.reset_password",
    targetType: "user",
    targetId: id,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
}

export async function toggleUserActive(id: number, ctx: AuditCtx) {
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) throw new NotFoundError("Không tìm thấy người dùng");
  const updated = await prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
    select: userSelect,
  });
  if (!updated.isActive) await revokeAllSessions(id);
  await recordAudit({
    actorId: ctx.actorId,
    action: updated.isActive ? "admin.user.unlock" : "admin.user.lock",
    targetType: "user",
    targetId: id,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return updated;
}

export async function softDeleteUser(id: number, ctx: AuditCtx) {
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) throw new NotFoundError("Không tìm thấy người dùng");
  if (user.id === ctx.actorId) {
    throw new ConflictError("Không thể tự xóa tài khoản của chính mình");
  }
  await prisma.user.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
  await revokeAllSessions(id);
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.user.delete",
    targetType: "user",
    targetId: id,
    metadata: { username: user.username },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
}
