import prisma from "../utils/prisma";
import { recordAudit } from "./auditService";
import { issueIfCompleted } from "./certificateService";
import { NotFoundError, BadRequestError, ForbiddenError } from "../utils/errors";

const SUPPORTED_PROVIDERS = ["url", "youtube", "vimeo", "cloudflare"] as const;
export type VideoProvider = (typeof SUPPORTED_PROVIDERS)[number];

export function resolvePlayback(video: {
  provider: string;
  providerId: string | null;
  videoUrl: string | null;
}): { provider: string; playbackUrl: string; embeddable: boolean } {
  const videoUrl = video.videoUrl ?? "";
  switch (video.provider) {
    case "youtube": {
      const id = video.providerId ?? extractYoutubeId(videoUrl);
      return {
        provider: "youtube",
        playbackUrl: id ? `https://www.youtube.com/embed/${id}` : videoUrl,
        embeddable: true,
      };
    }
    case "vimeo": {
      const id = video.providerId ?? extractVimeoId(videoUrl);
      return {
        provider: "vimeo",
        playbackUrl: id ? `https://player.vimeo.com/video/${id}` : videoUrl,
        embeddable: true,
      };
    }
    case "cloudflare":
      // Production note: sign URL with short TTL here
      return { provider: "cloudflare", playbackUrl: videoUrl, embeddable: true };
    default:
      return { provider: "url", playbackUrl: videoUrl, embeddable: true };
  }
}

function extractYoutubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
  return m ? m[1] : null;
}

function extractVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
}

export async function getVideoForUser(id: number, userId?: number) {
  const video = await prisma.video.findFirst({
    where: { id, deletedAt: null, course: { deletedAt: null, isActive: true } },
    include: { course: { select: { id: true, title: true, slug: true } } },
  });
  if (!video) throw new NotFoundError("Không tìm thấy video");

  // Anonymous users can only access videos flagged as free preview
  if (!userId && !video.isFreePreview) {
    throw new ForbiddenError("Vui lòng đăng nhập để xem bài học này");
  }

  let progress: { lastPosition: number; watched: boolean; watchSeconds: number } | null = null;
  if (userId) {
    const uv = await prisma.userVideo.findUnique({
      where: { userId_videoId: { userId, videoId: id } },
    });
    progress = uv
      ? { lastPosition: uv.lastPosition, watched: uv.watched, watchSeconds: uv.watchSeconds }
      : { lastPosition: 0, watched: false, watchSeconds: 0 };
  }

  // Lightweight prev/next siblings (ordered) so the player can offer "next lesson" navigation.
  const siblings = await prisma.video.findMany({
    where: { courseId: video.courseId, deletedAt: null },
    orderBy: { sortOrder: "asc" },
    select: { id: true, title: true, isFreePreview: true },
  });
  const idx = siblings.findIndex((s) => s.id === video.id);
  const nav = {
    prev: idx > 0 ? siblings[idx - 1] : null,
    next: idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null,
    index: idx,
    total: siblings.length,
  };

  return {
    ...video,
    playback: resolvePlayback(video),
    progress,
    nav,
  };
}

export async function markProgress(
  videoId: number,
  userId: number,
  lastPosition: number,
  watchSeconds: number,
  completed: boolean,
) {
  const video = await prisma.video.findFirst({ where: { id: videoId, deletedAt: null } });
  if (!video) throw new NotFoundError("Không tìm thấy video");
  await prisma.userVideo.upsert({
    where: { userId_videoId: { userId, videoId } },
    update: {
      lastPosition,
      watchSeconds: { increment: Math.max(0, watchSeconds) },
      watched: completed || undefined,
      watchedAt: completed ? new Date() : undefined,
    },
    create: {
      userId,
      videoId,
      lastPosition,
      watchSeconds: Math.max(0, watchSeconds),
      watched: completed,
      watchedAt: completed ? new Date() : undefined,
    },
  });

  if (completed) {
    const [totalVideos, watchedVideos] = await Promise.all([
      prisma.video.count({ where: { courseId: video.courseId, deletedAt: null } }),
      prisma.userVideo.count({
        where: {
          userId,
          watched: true,
          video: { courseId: video.courseId, deletedAt: null },
        },
      }),
    ]);
    if (totalVideos > 0 && totalVideos === watchedVideos) {
      await prisma.userCourse.upsert({
        where: { userId_courseId: { userId, courseId: video.courseId } },
        update: { completed: true, completedAt: new Date() },
        create: { userId, courseId: video.courseId, completed: true, completedAt: new Date() },
      });
      // Auto-issue certificate (idempotent inside)
      await issueIfCompleted(userId, video.courseId);
    }
  }
}

export async function listCourseVideos(courseId: number) {
  return prisma.video.findMany({
    where: { courseId, deletedAt: null },
    orderBy: { sortOrder: "asc" },
  });
}

export type LessonContentType = "video" | "pdf" | "word" | "markdown" | "text";
const TEXT_TYPES: LessonContentType[] = ["markdown", "text"];

export interface CreateVideoInput {
  title: string;
  description?: string;
  provider?: VideoProvider;
  providerId?: string;
  contentType?: LessonContentType;
  videoUrl?: string;
  contentText?: string;
  durationSec?: number;
  sortOrder?: number;
  isFreePreview?: boolean;
}

export interface AuditCtx {
  actorId: number;
  ip?: string;
  userAgent?: string;
}

function autoDetectProvider(videoUrl: string): { provider: VideoProvider; providerId?: string } {
  const yt = extractYoutubeId(videoUrl);
  if (yt) return { provider: "youtube", providerId: yt };
  const vm = extractVimeoId(videoUrl);
  if (vm) return { provider: "vimeo", providerId: vm };
  return { provider: "url" };
}

export async function createVideo(courseId: number, input: CreateVideoInput, ctx: AuditCtx) {
  const course = await prisma.course.findFirst({ where: { id: courseId, deletedAt: null } });
  if (!course) throw new NotFoundError("Không tìm thấy khóa học");

  const contentType: LessonContentType = input.contentType ?? "video";
  const isText = TEXT_TYPES.includes(contentType);

  let provider: VideoProvider = input.provider ?? "url";
  let providerId = input.providerId;
  if (contentType === "video" && !input.provider) {
    const detected = autoDetectProvider(input.videoUrl ?? "");
    provider = detected.provider;
    providerId = providerId ?? detected.providerId;
  }
  if (!SUPPORTED_PROVIDERS.includes(provider)) {
    throw new BadRequestError(`Provider không hỗ trợ: ${provider}`);
  }

  const max = await prisma.video.aggregate({
    where: { courseId, deletedAt: null },
    _max: { sortOrder: true },
  });

  const video = await prisma.video.create({
    data: {
      courseId,
      title: input.title,
      description: input.description,
      provider: isText ? "url" : provider,
      providerId: isText ? null : providerId,
      contentType,
      videoUrl: isText ? null : input.videoUrl || null,
      contentText: isText ? input.contentText ?? null : null,
      durationSec: input.durationSec,
      sortOrder: input.sortOrder ?? (max._max.sortOrder ?? 0) + 1,
      isFreePreview: input.isFreePreview ?? false,
    },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.video.create",
    targetType: "video",
    targetId: video.id,
    metadata: { courseId, title: input.title },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return video;
}

export interface UpdateVideoInput {
  title?: string;
  description?: string;
  provider?: VideoProvider;
  providerId?: string;
  contentType?: LessonContentType;
  videoUrl?: string;
  contentText?: string;
  durationSec?: number;
  sortOrder?: number;
  isFreePreview?: boolean;
}

export async function updateVideo(id: number, input: UpdateVideoInput, ctx: AuditCtx) {
  const existing = await prisma.video.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError("Không tìm thấy video");
  if (input.provider && !SUPPORTED_PROVIDERS.includes(input.provider)) {
    throw new BadRequestError(`Provider không hỗ trợ: ${input.provider}`);
  }

  const data: {
    title?: string;
    description?: string;
    provider?: string;
    providerId?: string | null;
    contentType?: string;
    videoUrl?: string | null;
    contentText?: string | null;
    durationSec?: number;
    sortOrder?: number;
    isFreePreview?: boolean;
  } = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.durationSec !== undefined) data.durationSec = input.durationSec;
  if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
  if (input.isFreePreview !== undefined) data.isFreePreview = input.isFreePreview;

  // Content fields: when contentType is provided, normalize the matching content
  // field and clear the other so a lesson never holds stale video/text data.
  const effectiveType = (input.contentType ?? existing.contentType) as LessonContentType;
  const isText = TEXT_TYPES.includes(effectiveType);
  if (input.contentType !== undefined) data.contentType = input.contentType;

  if (isText) {
    if (input.contentText !== undefined) data.contentText = input.contentText;
    if (input.contentType !== undefined) {
      data.videoUrl = null;
      data.provider = "url";
      data.providerId = null;
    }
  } else {
    if (input.videoUrl !== undefined) {
      const url = input.videoUrl || null;
      data.videoUrl = url;
      if (effectiveType === "video") {
        const det = autoDetectProvider(url ?? "");
        data.provider = input.provider ?? det.provider;
        data.providerId = input.providerId ?? det.providerId ?? null;
      } else {
        data.provider = "url";
        data.providerId = null;
      }
    } else if (input.provider !== undefined) {
      data.provider = input.provider;
      if (input.providerId !== undefined) data.providerId = input.providerId;
    }
    if (input.contentType !== undefined) data.contentText = null;
  }

  const video = await prisma.video.update({ where: { id }, data });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.video.update",
    targetType: "video",
    targetId: id,
    metadata: input as Record<string, unknown>,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
  return video;
}

export async function softDeleteVideo(id: number, ctx: AuditCtx) {
  const existing = await prisma.video.findFirst({ where: { id, deletedAt: null } });
  if (!existing) throw new NotFoundError("Không tìm thấy video");
  await prisma.video.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.video.delete",
    targetType: "video",
    targetId: id,
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
}

export async function reorderVideos(
  items: { id: number; sortOrder: number }[],
  ctx: AuditCtx,
) {
  await prisma.$transaction(
    items.map((it) =>
      prisma.video.update({
        where: { id: it.id },
        data: { sortOrder: it.sortOrder },
      }),
    ),
  );
  await recordAudit({
    actorId: ctx.actorId,
    action: "admin.video.reorder",
    metadata: { count: items.length },
    ip: ctx.ip,
    userAgent: ctx.userAgent,
  });
}
