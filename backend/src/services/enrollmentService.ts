import prisma from "../utils/prisma";
import { Prisma } from "@prisma/client";
import { ConflictError, NotFoundError } from "../utils/errors";
import { recordAudit } from "./auditService";

export interface ListEnrollmentsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  courseId?: number;
  userId?: number;
}

export async function listEnrollments(params: ListEnrollmentsParams) {
  const page = params.page ?? 1;
  const pageSize = Math.min(params.pageSize ?? 20, 100);
  const where: Prisma.EnrollmentWhereInput = {
    ...(params.courseId ? { courseId: params.courseId } : {}),
    ...(params.userId ? { userId: params.userId } : {}),
    ...(params.search
      ? {
          OR: [
            { user: { fullName: { contains: params.search } } },
            { user: { username: { contains: params.search } } },
            { course: { title: { contains: params.search } } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.enrollment.count({ where }),
    prisma.enrollment.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, username: true, email: true } },
        course: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { grantedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    items,
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  };
}

export interface CreateEnrollmentInput {
  userId: number;
  courseId: number;
  expiresAt?: string | Date | null;
}

export interface AuditCtx {
  actorId: number;
  ip?: string;
  userAgent?: string;
}

export async function createEnrollment(input: CreateEnrollmentInput, ctx: AuditCtx) {
  const [user, course] = await Promise.all([
    prisma.user.findFirst({ where: { id: input.userId, deletedAt: null } }),
    prisma.course.findFirst({ where: { id: input.courseId, deletedAt: null } }),
  ]);
  if (!user) throw new NotFoundError("Không tìm thấy người dùng");
  if (!course) throw new NotFoundError("Không tìm thấy khóa học");

  const existing = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: input.userId, courseId: input.courseId } },
  });
  if (existing) throw new ConflictError("Người dùng đã được cấp khóa học này");

  const enrollment = await prisma.enrollment.create({
    data: {
      userId: input.userId,
      courseId: input.courseId,
      grantedBy: ctx.actorId,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
    },
    include: {
      user: { select: { id: true, fullName: true, username: true } },
      course: { select: { id: true, title: true } },
    },
  });

  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.enrollment.create",
    targetType: "enrollment",
    targetId: enrollment.id,
    metadata: { userId: input.userId, courseId: input.courseId },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });

  return enrollment;
}

export async function updateEnrollment(
  id: number,
  expiresAt: string | Date | null,
  ctx: AuditCtx,
) {
  const existing = await prisma.enrollment.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Không tìm thấy enrollment");
  const updated = await prisma.enrollment.update({
    where: { id },
    data: { expiresAt: expiresAt ? new Date(expiresAt) : null },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.enrollment.update",
    targetType: "enrollment",
    targetId: id,
    metadata: { expiresAt },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return updated;
}

export async function deleteEnrollment(id: number, ctx: AuditCtx) {
  const existing = await prisma.enrollment.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Không tìm thấy enrollment");
  await prisma.enrollment.delete({ where: { id } });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.enrollment.delete",
    targetType: "enrollment",
    targetId: id,
    metadata: { userId: existing.userId, courseId: existing.courseId },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
}
