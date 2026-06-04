import { Request, Response, NextFunction } from "express";
import * as courseService from "../services/courseService";
import { success } from "../utils/response";
import { AuthRequest } from "../middlewares/auth";

export async function listCourses(req: Request, res: Response, next: NextFunction) {
  try {
    const q = req.query as unknown as {
      page?: number;
      pageSize?: number;
      search?: string;
      categoryId?: number;
    };
    const result = await courseService.listPublicCourses(q);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function getCourseDetail(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    const course = await courseService.getCourseDetail(id, false, req.user?.id);
    return success(res, course);
  } catch (err) {
    next(err);
  }
}

export async function listMyCourses(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const items = await courseService.listMyCourses(req.user!.id);
    return success(res, { items });
  } catch (err) {
    next(err);
  }
}
