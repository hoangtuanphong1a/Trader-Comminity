import prisma from "../utils/prisma";
import { Prisma } from "@prisma/client";
import { recordAudit } from "./auditService";
import { NotFoundError, ConflictError } from "../utils/errors";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 200);
}

export interface ListCoursesParams {
  page?: number;
  pageSize?: number;
  search?: string;
  includeInactive?: boolean;
  categoryId?: number;
}

export async function listPublicCourses(params: ListCoursesParams) {
  const page = params.page ?? 1;
  const pageSize = Math.min(params.pageSize ?? 12, 50);
  const where: Prisma.CourseWhereInput = {
    deletedAt: null,
    isActive: true,
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    // Match the keyword against title OR description so search surfaces
    // relevant courses, not just exact title hits. The DB collation is
    // case- and accent-insensitive (e.g. "phan tich" finds "Phân tích").
    ...(params.search
      ? {
          OR: [
            { title: { contains: params.search } },
            { description: { contains: params.search } },
          ],
        }
      : {}),
  };
  const [total, items] = await Promise.all([
    prisma.course.count({ where }),
    prisma.course.findMany({
      where,
      include: {
        _count: { select: { videos: { where: { deletedAt: null } } } },
        category: { select: { id: true, name: true, slug: true } },
      },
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

export async function listAdminCourses(params: ListCoursesParams) {
  const page = params.page ?? 1;
  const pageSize = Math.min(params.pageSize ?? 20, 100);
  const where: Prisma.CourseWhereInput = {
    deletedAt: null,
    ...(params.includeInactive ? {} : {}),
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(params.search ? { title: { contains: params.search } } : {}),
  };
  const [total, items] = await Promise.all([
    prisma.course.count({ where }),
    prisma.course.findMany({
      where,
      include: {
        _count: { select: { videos: { where: { deletedAt: null } } } },
        category: { select: { id: true, name: true, slug: true } },
      },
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

export async function getCourseDetail(
  id: number,
  includeInactive = false,
  userId?: number,
) {
  const course = await prisma.course.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(includeInactive ? {} : { isActive: true }),
    },
    include: {
      videos: {
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
      },
      _count: { select: { videos: { where: { deletedAt: null } } } },
    },
  });
  if (!course) throw new NotFoundError("Không tìm thấy khóa học");

  if (!userId) {
    return { ...course, progress: null };
  }

  const userVideos = await prisma.userVideo.findMany({
    where: { userId, videoId: { in: course.videos.map((v) => v.id) } },
    select: {
      videoId: true,
      watched: true,
      watchSeconds: true,
      lastPosition: true,
      watchedAt: true,
    },
  });
  const progressMap = new Map(userVideos.map((uv) => [uv.videoId, uv]));
  const videos = course.videos.map((v) => ({
    ...v,
    progress: progressMap.get(v.id) ?? null,
  }));
  const totalVideos = videos.length;
  const watchedCount = videos.filter((v) => v.progress?.watched).length;
  const completionPercent =
    totalVideos === 0 ? 0 : Math.round((watchedCount / totalVideos) * 100);

  return {
    ...course,
    videos,
    progress: {
      totalVideos,
      watchedCount,
      completionPercent,
    },
  };
}

export async function listMyCourses(userId: number) {
  const courses = await prisma.course.findMany({
    where: { deletedAt: null, isActive: true },
    include: {
      videos: {
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
        select: { id: true, title: true, sortOrder: true },
      },
      category: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const videoIds = courses.flatMap((c) => c.videos.map((v) => v.id));
  const courseIds = courses.map((c) => c.id);

  const [userVideos, certificates] = await Promise.all([
    videoIds.length
      ? prisma.userVideo.findMany({ where: { userId, videoId: { in: videoIds } } })
      : Promise.resolve([]),
    courseIds.length
      ? prisma.certificate.findMany({ where: { userId, courseId: { in: courseIds } } })
      : Promise.resolve([]),
  ]);
  const progressByVideo = new Map(userVideos.map((uv) => [uv.videoId, uv]));
  const certByCourse = new Map(certificates.map((c) => [c.courseId, c]));

  return courses.map((c) => {
    const total = c.videos.length;
    const watched = c.videos.filter((v) => progressByVideo.get(v.id)?.watched).length;
    const inProgressEntries = c.videos
      .map((v) => progressByVideo.get(v.id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
    const continueFrom = inProgressEntries.find((p) => !p.watched) ?? inProgressEntries[0];
    const cert = certByCourse.get(c.id);
    return {
      id: c.id,
      title: c.title,
      slug: c.slug,
      thumbnail: c.thumbnail,
      description: c.description,
      category: c.category,
      totalVideos: total,
      watchedCount: watched,
      completionPercent: total === 0 ? 0 : Math.round((watched / total) * 100),
      continueVideoId: continueFrom?.videoId ?? c.videos[0]?.id ?? null,
      certificate: cert ? { code: cert.code, issuedAt: cert.issuedAt } : null,
    };
  });
}

export interface CreateCourseInput {
  title: string;
  description?: string;
  thumbnail?: string;
  categoryId?: number | null;
}

export interface AuditCtx {
  actorId: number;
  ip?: string;
  userAgent?: string;
}

async function generateUniqueSlug(base: string): Promise<string> {
  const baseSlug = slugify(base) || "course";
  let candidate = baseSlug;
  let counter = 1;
  while (await prisma.course.findUnique({ where: { slug: candidate } })) {
    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
  return candidate;
}

export async function createCourse(input: CreateCourseInput, ctx: AuditCtx) {
  const slug = await generateUniqueSlug(input.title);
  const course = await prisma.course.create({
    data: {
      title: input.title,
      description: input.description,
      thumbnail: input.thumbnail,
      categoryId: input.categoryId ?? null,
      slug,
    },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.course.create",
    targetType: "course",
    targetId: course.id,
    metadata: { title: course.title },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return course;
}

export interface UpdateCourseInput {
  title?: string;
  description?: string;
  thumbnail?: string;
  categoryId?: number | null;
  isActive?: boolean;
}

export async function updateCourse(id: number, input: UpdateCourseInput, ctx: AuditCtx) {
  const existing = await prisma.course.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError("Không tìm thấy khóa học");
  const course = await prisma.course.update({ where: { id }, data: input });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.course.update",
    targetType: "course",
    targetId: id,
    metadata: input as Record<string, unknown>,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return course;
}

export async function toggleCourseActive(id: number, ctx: AuditCtx) {
  const existing = await prisma.course.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError("Không tìm thấy khóa học");
  const course = await prisma.course.update({
    where: { id },
    data: { isActive: !existing.isActive },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: course.isActive ? "admin.course.show" : "admin.course.hide",
    targetType: "course",
    targetId: id,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return course;
}

export async function softDeleteCourse(id: number, ctx: AuditCtx) {
  const existing = await prisma.course.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError("Không tìm thấy khóa học");
  await prisma.course.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
  await prisma.video.updateMany({
    where: { courseId: id, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.course.delete",
    targetType: "course",
    targetId: id,
    metadata: { title: existing.title },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
}
