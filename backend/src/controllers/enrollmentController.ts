import { Response, NextFunction } from "express";
import { AuthRequest } from "../middlewares/auth";
import * as enrollmentService from "../services/enrollmentService";
import { success, created } from "../utils/response";

function ctx(req: AuthRequest) {
  return {
    actorId: req.user!.id,
    ip: req.ip,
    userAgent: req.headers["user-agent"]?.toString(),
  };
}

export async function list(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const q = req.query as unknown as {
      page?: number;
      pageSize?: number;
      search?: string;
      courseId?: number;
      userId?: number;
    };
    return success(res, await enrollmentService.listEnrollments(q));
  } catch (err) {
    next(err);
  }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const body = req.body as enrollmentService.CreateEnrollmentInput;
    return created(res, await enrollmentService.createEnrollment(body, ctx(req)));
  } catch (err) {
    next(err);
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    const { expiresAt } = req.body as { expiresAt: string | null };
    return success(res, await enrollmentService.updateEnrollment(id, expiresAt, ctx(req)));
  } catch (err) {
    next(err);
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await enrollmentService.deleteEnrollment(Number(req.params.id), ctx(req));
    return success(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}
