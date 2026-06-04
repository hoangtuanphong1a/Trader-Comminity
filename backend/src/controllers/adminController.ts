import { Response, NextFunction } from "express";
import * as userService from "../services/userService";
import * as courseService from "../services/courseService";
import * as videoService from "../services/videoService";
import * as bulkService from "../services/bulkService";
import * as dashboardService from "../services/dashboardService";
import { streamUsersCsv } from "../services/exportService";
import { success, created } from "../utils/response";
import { AuthRequest } from "../middlewares/auth";

function ctx(req: AuthRequest) {
  return {
    actorId: req.user!.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"]?.toString(),
  };
}

// ----- Users -----
export async function listUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const q = req.query as unknown as {
      page: number;
      pageSize: number;
      search?: string;
      role?: "admin" | "user";
      isActive?: boolean;
    };
    return success(res, await userService.listUsers(q));
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await userService.createUser(req.body as userService.CreateUserInput, ctx(req));
    return created(res, user);
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await userService.updateUser(
      Number(req.params.id),
      req.body as userService.UpdateUserInput,
      ctx(req),
    );
    return success(res, user);
  } catch (err) {
    next(err);
  }
}

export async function resetUserPassword(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { password } = req.body as { password: string };
    await userService.resetPassword(Number(req.params.id), password, ctx(req));
    return success(res, { reset: true }, "Đặt lại mật khẩu thành công");
  } catch (err) {
    next(err);
  }
}

export async function toggleUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await userService.toggleUserActive(Number(req.params.id), ctx(req));
    return success(res, user);
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await userService.softDeleteUser(Number(req.params.id), ctx(req));
    return success(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}

// ----- Courses -----
export async function listAdminCourses(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const q = req.query as unknown as {
      page: number;
      pageSize: number;
      search?: string;
    };
    return success(res, await courseService.listAdminCourses(q));
  } catch (err) {
    next(err);
  }
}

export async function getAdminCourseDetail(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const course = await courseService.getCourseDetail(Number(req.params.id), true);
    return success(res, course);
  } catch (err) {
    next(err);
  }
}

export async function createCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const course = await courseService.createCourse(
      req.body as courseService.CreateCourseInput,
      ctx(req),
    );
    return created(res, course);
  } catch (err) {
    next(err);
  }
}

export async function updateCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const course = await courseService.updateCourse(
      Number(req.params.id),
      req.body as courseService.UpdateCourseInput,
      ctx(req),
    );
    return success(res, course);
  } catch (err) {
    next(err);
  }
}

export async function toggleCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const course = await courseService.toggleCourseActive(Number(req.params.id), ctx(req));
    return success(res, course);
  } catch (err) {
    next(err);
  }
}

export async function deleteCourse(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await courseService.softDeleteCourse(Number(req.params.id), ctx(req));
    return success(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}

// ----- Videos -----
export async function listCourseVideos(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const videos = await videoService.listCourseVideos(Number(req.params.courseId));
    return success(res, videos);
  } catch (err) {
    next(err);
  }
}

export async function createVideo(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const video = await videoService.createVideo(
      Number(req.params.courseId),
      req.body as videoService.CreateVideoInput,
      ctx(req),
    );
    return created(res, video);
  } catch (err) {
    next(err);
  }
}

export async function updateVideo(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const video = await videoService.updateVideo(
      Number(req.params.id),
      req.body as videoService.UpdateVideoInput,
      ctx(req),
    );
    return success(res, video);
  } catch (err) {
    next(err);
  }
}

export async function deleteVideo(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await videoService.softDeleteVideo(Number(req.params.id), ctx(req));
    return success(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}

export async function reorderVideos(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { videos } = req.body as { videos: { id: number; sortOrder: number }[] };
    await videoService.reorderVideos(videos, ctx(req));
    return success(res, { reordered: true });
  } catch (err) {
    next(err);
  }
}

// ----- Dashboard (legacy summary, kept for backward compat) -----
// Legacy endpoint — kept as an alias of the dashboard overview (deduplicated).
export async function dashboard(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    return success(res, await dashboardService.getOverview());
  } catch (err) {
    next(err);
  }
}

// ----- Bulk users -----
export async function bulkToggle(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { ids, active } = req.body as { ids: number[]; active: boolean };
    return success(
      res,
      await bulkService.bulkToggleUsers(ids, active, {
        actorId: req.user!.id,
        ip: req.ip,
        userAgent: req.headers["user-agent"]?.toString(),
      }),
    );
  } catch (err) {
    next(err);
  }
}

export async function bulkDelete(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { ids } = req.body as { ids: number[] };
    return success(
      res,
      await bulkService.bulkDeleteUsers(ids, {
        actorId: req.user!.id,
        ip: req.ip,
        userAgent: req.headers["user-agent"]?.toString(),
      }),
    );
  } catch (err) {
    next(err);
  }
}

// ----- Export -----
export async function exportUsersCsv(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await streamUsersCsv(res);
  } catch (err) {
    next(err);
  }
}
